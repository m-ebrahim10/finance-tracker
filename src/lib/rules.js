/**
 * Rule engine: first matching rule wins (rules are already sorted by priority).
 * "contains" = simple case-insensitive substring
 * "regex"    = full regular expression
 */
export function matchRule(description, rules) {
  const text = String(description || "");

  for (const rule of rules) {
    if (rule.matchType === "regex") {
      try {
        const re = new RegExp(rule.pattern, "i");
        if (re.test(text)) return rule;
      } catch {
        // bad regex — skip this rule
      }
    } else {
      // default: contains
      if (text.toLowerCase().includes(String(rule.pattern).toLowerCase())) {
        return rule;
      }
    }
  }

  return null;
}

/** Pull a stable "merchant-ish" token to turn into a new rule */
export function suggestPatternFromDescription(description) {
  const cleaned = String(description || "")
    .replace(/\s+/g, " ")
    .trim();
  // Take first 1–3 meaningful words, drop pure numbers
  const words = cleaned.split(" ").filter((w) => /[a-zA-Z]/.test(w));
  return words.slice(0, 2).join(" ") || cleaned.slice(0, 24);
}
