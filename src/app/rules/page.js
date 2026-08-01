import prisma from "@/lib/prisma";
import RulesManager from "@/components/RulesManager";

export const dynamic = "force-dynamic";

export default async function RulesPage() {
  const [rules, categories] = await Promise.all([
    prisma.categoryRule.findMany({
      include: { category: true },
      orderBy: [{ priority: "desc" }, { createdAt: "asc" }],
    }),
    prisma.category.findMany({ orderBy: { name: "asc" } }),
  ]);

  return <RulesManager initialRules={rules} categories={categories} />;
}
