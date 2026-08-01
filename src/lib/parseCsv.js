import Papa from "papaparse";
import { parseAmount, parseDate, normalizeMoney } from "./parseHelpers";

/**
 * CSV import with flexible column detection.
 * Banks name columns differently ("Details" vs "Description"), so we guess
 * then let you remap on the review screen if needed.
 *
 * Also handles statement files with a metadata preamble above the real table.
 */

const DATE_ALIASES = ["date", "transaction date", "posted", "posting date", "trans date"];
const DESC_ALIASES = [
  "description",
  "details",
  "narrative",
  "memo",
  "particulars",
  "transaction description",
];
const AMOUNT_ALIASES = ["amount", "value", "transaction amount"];
const DEBIT_ALIASES = ["debit", "withdrawal", "money out", "payments out", "out"];
const CREDIT_ALIASES = ["credit", "deposit", "money in", "deposits", "in"];
const TYPE_ALIASES = ["type", "transaction type", "txn type", "dr/cr", "credit/debit"];

/** Values that mean money out when amounts are unsigned */
const DEBIT_TYPE_WORDS =
  /^(payment|payments|debit|withdrawal|withdrawals|purchase|fee|fees|transfer out|eft out|pos)$/i;
/** Values that mean money in when amounts are unsigned */
const CREDIT_TYPE_WORDS =
  /^(deposit|deposits|credit|salary|income|transfer in|eft in|interest|refund)$/i;

function normalizeHeader(h) {
  return String(h || "")
    .trim()
    .toLowerCase()
    .replace(/^\uFEFF/, "");
}

function findColumn(headers, aliases) {
  const normalized = headers.map(normalizeHeader);
  for (const alias of aliases) {
    const idx = normalized.indexOf(alias);
    if (idx !== -1) return headers[idx];
  }
  // Partial match only for longer aliases ("money out"), not "in"/"out"
  for (let i = 0; i < normalized.length; i++) {
    if (aliases.some((a) => a.length >= 4 && normalized[i].includes(a))) {
      return headers[i];
    }
  }
  return null;
}

function scoreHeaderRow(cells) {
  const normalized = cells.map(normalizeHeader).filter(Boolean);
  if (normalized.length < 2) return 0;

  let score = 0;
  if (normalized.some((h) => DATE_ALIASES.some((a) => h === a || h.includes(a)))) score += 3;
  if (normalized.some((h) => DESC_ALIASES.some((a) => h === a || h.includes(a)))) score += 3;
  if (normalized.some((h) => AMOUNT_ALIASES.some((a) => h === a || h.includes(a)))) score += 3;
  if (normalized.some((h) => DEBIT_ALIASES.some((a) => h === a || h.includes(a)))) score += 2;
  if (normalized.some((h) => CREDIT_ALIASES.some((a) => h === a || h.includes(a)))) score += 2;
  if (normalized.some((h) => TYPE_ALIASES.some((a) => h === a || h.includes(a)))) score += 1;
  return score;
}

/**
 * Find the real transaction header row in files that start with account metadata.
 * Returns { headers, dataRows } or null if none found.
 */
function extractTableFromRows(matrix) {
  let bestIdx = -1;
  let bestScore = 0;

  for (let i = 0; i < matrix.length; i++) {
    const score = scoreHeaderRow(matrix[i] || []);
    if (score > bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }

  // Need at least date+description+amount-ish signal
  if (bestIdx === -1 || bestScore < 6) return null;

  const headers = (matrix[bestIdx] || []).map((h) => String(h || "").trim());
  const dataRows = [];

  for (let i = bestIdx + 1; i < matrix.length; i++) {
    const cells = matrix[i] || [];
    if (!cells.some((c) => String(c || "").trim())) continue;

    const row = {};
    headers.forEach((header, col) => {
      if (!header) return;
      row[header] = cells[col] ?? "";
    });
    dataRows.push(row);
  }

  return { headers: headers.filter(Boolean), dataRows, headerRowIndex: bestIdx };
}

function inferTypeFromLabel(label) {
  const text = String(label || "").trim();
  if (!text) return null;
  if (DEBIT_TYPE_WORDS.test(text)) return "debit";
  if (CREDIT_TYPE_WORDS.test(text)) return "credit";
  // Loose contains for bank-specific labels
  const lower = text.toLowerCase();
  if (/\b(payment|debit|withdrawal|purchase|fee)\b/.test(lower)) return "debit";
  if (/\b(deposit|credit|salary|income|refund|interest)\b/.test(lower)) return "credit";
  return null;
}

export function parseCsvText(text) {
  const notes = [];
  // Strip BOM
  const cleaned = String(text || "").replace(/^\uFEFF/, "");

  const rawParsed = Papa.parse(cleaned, {
    header: false,
    skipEmptyLines: "greedy",
  });

  const matrix = rawParsed.data || [];
  if (!matrix.length) {
    return { rows: [], notes: ["CSV is empty."], mapping: null, headers: [] };
  }

  const extracted = extractTableFromRows(matrix);
  let headers;
  let data;
  let mapping;

  if (extracted) {
    headers = extracted.headers;
    data = extracted.dataRows;
    if (extracted.headerRowIndex > 0) {
      notes.push(
        `Skipped ${extracted.headerRowIndex} preamble row(s); using transaction table starting at row ${extracted.headerRowIndex + 1}.`
      );
    }
  } else {
    // Fallback: first-row headers (simple CSVs)
    const parsed = Papa.parse(cleaned, {
      header: true,
      skipEmptyLines: true,
    });
    headers = parsed.meta.fields || [];
    data = parsed.data || [];
  }

  if (!headers.length) {
    return { rows: [], notes: ["CSV has no header row."], mapping: null, headers: [] };
  }

  mapping = {
    date: findColumn(headers, DATE_ALIASES),
    description: findColumn(headers, DESC_ALIASES),
    amount: findColumn(headers, AMOUNT_ALIASES),
    debit: findColumn(headers, DEBIT_ALIASES),
    credit: findColumn(headers, CREDIT_ALIASES),
    type: findColumn(headers, TYPE_ALIASES),
  };

  // Avoid treating a "Type" column named like "Deposit" as a credit amount column
  if (mapping.credit && mapping.type && mapping.credit === mapping.type) {
    mapping.credit = null;
  }
  if (mapping.debit && mapping.type && mapping.debit === mapping.type) {
    mapping.debit = null;
  }
  // "Deposit" as Type header shouldn't steal amount mapping via CREDIT_ALIASES contains
  if (mapping.credit && normalizeHeader(mapping.credit) === "type") {
    mapping.credit = null;
  }

  notes.push(`Detected columns: ${headers.join(", ")}`);

  if (!mapping.date) notes.push("Could not auto-detect a Date column — pick one below.");
  if (!mapping.description)
    notes.push("Could not auto-detect a Description column — pick one below.");
  if (!mapping.amount && !mapping.debit && !mapping.credit)
    notes.push("Could not auto-detect Amount/Debit/Credit columns — pick them below.");
  if (mapping.type) notes.push(`Using Type column "${mapping.type}" for Payment/Deposit.`);

  const rows = applyCsvMapping(data, mapping);
  notes.push(`Parsed ${rows.length} row(s) from CSV.`);

  return { rows, notes, mapping, headers, rawData: data };
}

export function applyCsvMapping(data, mapping) {
  const rows = [];

  for (let i = 0; i < data.length; i++) {
    const row = data[i];
    const date = parseDate(mapping.date ? row[mapping.date] : null);
    const description = mapping.description
      ? String(row[mapping.description] || "").trim()
      : "";

    let amount = null;
    let type = null;

    if (mapping.debit || mapping.credit) {
      const debit = mapping.debit ? parseAmount(row[mapping.debit]) : null;
      const credit = mapping.credit ? parseAmount(row[mapping.credit]) : null;
      if (debit) {
        amount = Math.abs(debit);
        type = "debit";
      } else if (credit) {
        amount = Math.abs(credit);
        type = "credit";
      }
    } else if (mapping.amount) {
      const raw = parseAmount(row[mapping.amount]);
      const fromType = mapping.type
        ? inferTypeFromLabel(row[mapping.type])
        : null;
      const normalized = normalizeMoney(raw, fromType || undefined);
      amount = normalized.amount;
      type = normalized.type;
    }

    if (!date || !description || amount === null) continue;

    rows.push({
      id: `csv-${i + 1}`,
      date,
      description,
      amount,
      type,
      rawText: JSON.stringify(row),
      include: true,
    });
  }

  return rows;
}
