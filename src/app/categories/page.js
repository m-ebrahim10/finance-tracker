import prisma from "@/lib/prisma";
import CategorizationWorkspace from "@/components/CategorizationWorkspace";

export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  const uncategorizedCategory = await prisma.category.findFirst({
    where: { name: "Uncategorized" },
  });

  const uncategorizedFilter = {
    OR: [
      { categoryId: null },
      ...(uncategorizedCategory ? [{ categoryId: uncategorizedCategory.id }] : []),
    ],
  };

  const [categories, uncategorized, categorizedTx] = await Promise.all([
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.transaction.findMany({
      where: uncategorizedFilter,
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    }),
    prisma.transaction.findMany({
      where: {
        NOT: uncategorizedFilter,
        categoryId: { not: null },
      },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    }),
  ]);

  const categoryStats = {};
  const categorizedByCategory = {};
  for (const cat of categories) {
    categoryStats[cat.id] = { count: 0, total: 0 };
    categorizedByCategory[cat.id] = [];
  }

  for (const t of categorizedTx) {
    if (!t.categoryId || !categoryStats[t.categoryId]) continue;
    categoryStats[t.categoryId].count += 1;
    categoryStats[t.categoryId].total += t.amount;
    categorizedByCategory[t.categoryId].push({
      id: t.id,
      description: t.description,
      amount: t.amount,
      type: t.type,
      date: t.date.toISOString(),
    });
  }

  const serialized = uncategorized.map((t) => ({
    id: t.id,
    description: t.description,
    amount: t.amount,
    type: t.type,
    date: t.date.toISOString(),
  }));

  return (
    <CategorizationWorkspace
      uncategorized={serialized}
      categories={categories}
      categoryStats={categoryStats}
      categorizedByCategory={categorizedByCategory}
    />
  );
}
