export function formatMoney(value, { signed = false, type } = {}) {
  const abs = Math.abs(Number(value) || 0);
  const formatted = abs.toLocaleString("en-ZA", {
    style: "currency",
    currency: "ZAR",
    minimumFractionDigits: 2,
  });
  if (type === "debit" || (signed && value < 0)) return `-${formatted}`;
  if (type === "credit" || (signed && value > 0)) return `+${formatted}`;
  return formatted;
}

export function formatShortDate(date) {
  return new Date(date).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function monthBounds(monthValue) {
  const [year, month] = monthValue.split("-").map(Number);
  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 1));
  return { start, end };
}

export function currentMonthValue() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export function relativeTime(date) {
  const diff = Date.now() - new Date(date).getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  if (days <= 0) return "Imported today";
  if (days === 1) return "Imported 1 day ago";
  if (days < 30) return `Imported ${days} days ago`;
  return `Imported ${Math.floor(days / 30)} mo ago`;
}

/** Simple merchant glyph from description keywords */
export function merchantGlyph(description = "") {
  const d = description.toLowerCase();
  if (/coffee|starbucks|cafe|dunkin/.test(d)) return "coffee";
  if (/amazon|shop|store|target|walmart/.test(d)) return "cart";
  if (/uber|lyft|taxi|transit|gas|shell/.test(d)) return "car";
  if (/netflix|spotify|hulu|subscription|mobile|t-mobile|verizon/.test(d))
    return "phone";
  if (/restaurant|sweetgreen|mcdonald|dining|food/.test(d)) return "food";
  return "receipt";
}

export function categoryGlyph(name = "") {
  const n = name.toLowerCase();
  if (/going out|dining|food|entertainment/.test(n)) return "cocktail";
  if (/grocer/.test(n)) return "basket";
  if (/bill|utilit/.test(n)) return "bill";
  if (/rent|hous/.test(n)) return "home";
  if (/subscrip/.test(n)) return "refresh";
  if (/transport/.test(n)) return "car";
  if (/income/.test(n)) return "wallet";
  return "tag";
}
