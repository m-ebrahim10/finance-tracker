import prisma from "@/lib/prisma";
import { matchRule } from "@/lib/rules";
import { suggestCategoriesWithAi } from "@/lib/aiSuggest";

/**
 * Categorization pipeline:
 *   hybrid → rules first, then AI for leftovers
 *   rules  → rules only
 *   manual → everything Uncategorized (unless user already picked a category)
 */
export async function categorizeTransactions(rows) {
  const settings = await prisma.settings.findUnique({ where: { id: "default" } });
  const mode = settings?.classificationMode || "hybrid";

  const categories = await prisma.category.findMany();
  const uncategorized = categories.find((c) => c.name === "Uncategorized");
  const rules = await prisma.categoryRule.findMany({
    orderBy: [{ priority: "desc" }, { createdAt: "asc" }],
  });

  const result = rows.map((row) => {
    // User already chose on the review screen
    if (row.categoryId) {
      return { ...row, categorizedBy: row.categorizedBy || "manual" };
    }

    if (mode === "manual") {
      return {
        ...row,
        categoryId: uncategorized?.id || null,
        categorizedBy: "none",
      };
    }

    const ruleHit = matchRule(row.description, rules);
    if (ruleHit) {
      return {
        ...row,
        categoryId: ruleHit.categoryId,
        categorizedBy: "rule",
      };
    }

    return {
      ...row,
      categoryId: uncategorized?.id || null,
      categorizedBy: "none",
      needsAi: mode === "hybrid",
    };
  });

  if (mode === "hybrid") {
    const needsAi = result.filter((r) => r.needsAi);
    if (needsAi.length > 0 && settings?.openaiApiKey) {
      const suggestions = await suggestCategoriesWithAi({
        rows: needsAi,
        categories,
        apiKey: settings.openaiApiKey,
      });

      for (const row of result) {
        if (!row.needsAi) continue;
        const suggestion = suggestions[row.id] || suggestions[row.description];
        if (suggestion) {
          const cat = categories.find(
            (c) => c.id === suggestion || c.name === suggestion
          );
          if (cat) {
            row.categoryId = cat.id;
            row.categorizedBy = "ai";
          }
        }
        delete row.needsAi;
      }
    } else {
      for (const row of result) delete row.needsAi;
    }
  }

  return result;
}
