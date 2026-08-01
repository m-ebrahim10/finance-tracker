import prisma from "@/lib/prisma";
import { currentMonthValue, monthBounds } from "@/lib/format";

export async function resolveDefaultMonth(requested) {
  if (requested) return requested;

  const latest = await prisma.transaction.findFirst({
    orderBy: { date: "desc" },
    select: { date: true },
  });
  if (!latest) return currentMonthValue();

  const d = latest.date;
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function buildAnalytics(transactions, uncategorizedCategoryId) {
  const spent = transactions
    .filter((t) => t.type === "debit")
    .reduce((sum, t) => sum + t.amount, 0);
  const income = transactions
    .filter((t) => t.type === "credit")
    .reduce((sum, t) => sum + t.amount, 0);

  const byName = new Map();
  for (const t of transactions) {
    if (t.type !== "debit") continue;
    const cat = t.category;
    if (!cat || cat.id === uncategorizedCategoryId || cat.name === "Uncategorized") {
      continue;
    }
    const prev = byName.get(cat.name) || {
      id: cat.id,
      name: cat.name,
      amount: 0,
      color: cat.color,
      count: 0,
    };
    prev.amount += t.amount;
    prev.count += 1;
    byName.set(cat.name, prev);
  }

  const segments = [...byName.values()]
    .sort((a, b) => b.amount - a.amount)
    .map((s) => ({
      ...s,
      pct: spent > 0 ? (s.amount / spent) * 100 : 0,
    }));

  return {
    spent,
    income,
    balance: income - spent,
    segments,
    transactionCount: transactions.length,
  };
}

export async function getAnalyticsForMonth(month) {
  const { start, end } = monthBounds(month);
  const uncategorizedCategory = await prisma.category.findFirst({
    where: { name: "Uncategorized" },
  });

  const [transactions, uncategorizedCount, recentImports, availableMonths] =
    await Promise.all([
      prisma.transaction.findMany({
        where: { date: { gte: start, lt: end } },
        include: { category: true },
        orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      }),
      prisma.transaction.count({
        where: {
          OR: [
            { categoryId: null },
            ...(uncategorizedCategory
              ? [{ categoryId: uncategorizedCategory.id }]
              : []),
          ],
        },
      }),
      prisma.importBatch.findMany({
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
      prisma.transaction.findMany({
        select: { date: true },
        orderBy: { date: "desc" },
      }),
    ]);

  const monthSet = new Set();
  for (const t of availableMonths) {
    const key = `${t.date.getUTCFullYear()}-${String(t.date.getUTCMonth() + 1).padStart(2, "0")}`;
    monthSet.add(key);
  }

  const analytics = buildAnalytics(transactions, uncategorizedCategory?.id);

  return {
    month,
    ...analytics,
    uncategorizedCount,
    recentImports: recentImports.map((b) => ({
      id: b.id,
      fileName: b.fileName,
      createdAt: b.createdAt.toISOString(),
    })),
    availableMonths: [...monthSet],
    transactions: transactions.map((t) => ({
      id: t.id,
      date: t.date.toISOString(),
      description: t.description,
      amount: t.amount,
      type: t.type,
      categorizedBy: t.categorizedBy,
      categoryId: t.categoryId,
      category: t.category
        ? { id: t.category.id, name: t.category.name, color: t.category.color }
        : null,
    })),
  };
}
