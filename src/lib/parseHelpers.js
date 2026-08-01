/**
 * Shared helpers for turning messy bank text into clean transaction objects.
 *
 * A "parsed row" looks like:
 * { date: "2026-01-15", description: "UBER TRIP", amount: 120.5, type: "debit", rawText: "..." }
 */

/** Try several common bank date formats → ISO date string YYYY-MM-DD */
export function parseDate(value) {
  if (!value) return null;
  const cleaned = String(value).trim();

  // Already ISO-ish: 2026-01-15
  if (/^\d{4}-\d{2}-\d{2}/.test(cleaned)) {
    const d = new Date(cleaned.slice(0, 10));
    return Number.isNaN(d.getTime()) ? null : cleaned.slice(0, 10);
  }

  // DD/MM/YYYY or DD-MM-YYYY (common outside US)
  const dmy = cleaned.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]);
    let year = Number(dmy[3]);
    if (year < 100) year += 2000;
    const iso = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? null : iso;
  }

  // MM/DD/YYYY (US style) — only if day > 12 so we don't guess wrong
  const mdy = cleaned.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/);
  if (mdy && Number(mdy[1]) <= 12 && Number(mdy[2]) > 12) {
    const month = Number(mdy[1]);
    const day = Number(mdy[2]);
    let year = Number(mdy[3]);
    if (year < 100) year += 2000;
    const iso = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? null : iso;
  }

  const fallback = new Date(cleaned);
  if (!Number.isNaN(fallback.getTime())) {
    return fallback.toISOString().slice(0, 10);
  }

  return null;
}

/** Turn "1,234.56" / "(50.00)" / "-50" / "R 1 000,00" / "'-700.00" into a number */
export function parseAmount(value) {
  if (value === null || value === undefined || value === "") return null;
  let text = String(value).trim();
  // Excel / export artifacts
  text = text.replace(/^['"]+|['"]+$/g, "");
  text = text.replace(/\u00a0/g, " "); // nbsp
  text = text.replace(/Â/g, "");

  const negativeByParens = /^\(.*\)$/.test(text);
  const negativeByMinus = /^-/.test(text) || /-$/.test(text);

  // Currency letters / symbols / spaces
  text = text.replace(/[R$€£]/gi, "").replace(/\s/g, "");

  // SA style thousands+decimal: 1.234,56 or 1 000,00 already de-spaced → 1000,00
  if (/^\d{1,3}(\.\d{3})+,\d{2}$/.test(text) || /^\d+,\d{2}$/.test(text)) {
    text = text.replace(/\./g, "").replace(",", ".");
  } else {
    text = text.replace(/,/g, "");
  }

  text = text.replace(/[()]/g, "");
  if (negativeByParens || negativeByMinus) {
    text = text.replace(/^-/, "");
    text = `-${text}`;
  }

  const num = Number(text);
  return Number.isFinite(num) ? num : null;
}

export function inferType(amount) {
  if (amount === null || amount === undefined) return "debit";
  return amount < 0 ? "debit" : "credit";
}

/** Absolute amount + type (banks often show spend as positive in a Debit column) */
export function normalizeMoney(amount, explicitType) {
  if (amount === null) return { amount: null, type: explicitType || "debit" };
  if (explicitType === "debit" || explicitType === "credit") {
    return { amount: Math.abs(amount), type: explicitType };
  }
  if (amount < 0) return { amount: Math.abs(amount), type: "debit" };
  return { amount, type: "credit" };
}
