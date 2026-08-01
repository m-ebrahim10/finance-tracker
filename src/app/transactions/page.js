import prisma from "@/lib/prisma";
import LiveActivity from "@/components/LiveActivity";
import { getAnalyticsForMonth, resolveDefaultMonth } from "@/lib/analytics";

export const dynamic = "force-dynamic";

export default async function TransactionsPage({ searchParams }) {
  const params = await searchParams;
  const month = await resolveDefaultMonth(params?.month);
  const [initial, categories, uncategorized] = await Promise.all([
    getAnalyticsForMonth(month),
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.category.findFirst({ where: { name: "Uncategorized" } }),
  ]);

  return (
    <LiveActivity
      initial={initial}
      categories={categories}
      uncategorizedCategoryId={uncategorized?.id}
      initialCategoryId={params?.category || ""}
    />
  );
}
