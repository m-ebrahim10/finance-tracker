import { parseAmount, parseDate, normalizeMoney } from "./parseHelpers";

/**
 * Heuristic PDF text parser.
 *
 * Bank PDFs are messy. We look line-by-line for:
 *   DATE  ...description...  AMOUNT
 * and build candidate rows. You'll always review before saving.
 */

const DATE_AT_START =
  /^(\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}|\d{4}-\d{2}-\d{2})\b/;
const AMOUNT_AT_END =
  /([-+]?\(?R?\$?\s?\d{1,3}(?:,\d{3})*(?:\.\d{2})\)?|[-+]?\d+\.\d{2})\s*$/;

export function parsePdfText(text) {
  const lines = String(text)
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const rows = [];
  const notes = [];

  for (const line of lines) {
    const dateMatch = line.match(DATE_AT_START);
    if (!dateMatch) continue;

    const date = parseDate(dateMatch[1]);
    if (!date) continue;

    const withoutDate = line.slice(dateMatch[0].length).trim();
    const amountMatch = withoutDate.match(AMOUNT_AT_END);
    if (!amountMatch) continue;

    const rawAmount = parseAmount(amountMatch[1]);
    if (rawAmount === null) continue;

    const description = withoutDate
      .slice(0, withoutDate.length - amountMatch[0].length)
      .trim()
      .replace(/\s+/g, " ");

    if (!description || description.length < 2) continue;

    const { amount, type } = normalizeMoney(rawAmount);

    rows.push({
      id: `pdf-${rows.length + 1}`,
      date,
      description,
      amount,
      type,
      rawText: line,
      include: true,
    });
  }

  if (rows.length === 0) {
    notes.push(
      "No transaction-like lines found. PDF may be image-based or use an unusual layout — try CSV export from your bank."
    );
  } else {
    notes.push(`Found ${rows.length} candidate transaction(s) in PDF text.`);
  }

  return { rows, notes };
}
