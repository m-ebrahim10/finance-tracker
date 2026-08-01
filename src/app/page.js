import prisma from "@/lib/prisma";
import LiveOverview from "@/components/LiveOverview";
import { getAnalyticsForMonth, resolveDefaultMonth } from "@/lib/analytics";

export const dynamic = "force-dynamic";

export default async function HomePage({ searchParams }) {
  const params = await searchParams;
  const month = await resolveDefaultMonth(params?.month);
  const [initial, categories] = await Promise.all([
    getAnalyticsForMonth(month),
    prisma.category.findMany({ orderBy: { name: "asc" } }),
  ]);

  return <LiveOverview initial={initial} categories={categories} />;
}
