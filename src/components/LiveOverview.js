"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import UncategorizedBanner from "@/components/UncategorizedBanner";
import MetricCards from "@/components/MetricCards";
import SpendingDonut from "@/components/SpendingDonut";
import DashboardAddPanel from "@/components/DashboardAddPanel";
import { onDataChanged } from "@/lib/live";

export default function LiveOverview({ initial, categories }) {
  const router = useRouter();
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(
    async (month = data.month) => {
      setLoading(true);
      try {
        const res = await fetch(`/api/analytics?month=${encodeURIComponent(month)}`);
        const json = await res.json();
        if (res.ok) setData(json);
      } finally {
        setLoading(false);
      }
    },
    [data.month]
  );

  useEffect(() => {
    setData(initial);
  }, [initial]);

  useEffect(() => {
    return onDataChanged(() => {
      refresh();
    });
  }, [refresh]);

  const empty = data.transactionCount === 0 && data.uncategorizedCount === 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-primary">Overview</h1>
          <p className="mt-1 text-sm text-slate-500">
            {empty
              ? "Start by uploading a statement or adding a transaction."
              : "Live totals for your selected month."}
            {loading ? " Updating…" : ""}
          </p>
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          Month
          <input
            type="month"
            value={data.month}
            onChange={(e) => refresh(e.target.value)}
            className="rounded-md border border-border bg-white px-2.5 py-1.5"
          />
        </label>
      </div>

      {empty ? (
        <div className="ft-card grid gap-6 p-8 lg:grid-cols-2">
          <div>
            <p className="text-lg font-semibold text-primary">Your ledger is empty</p>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-600">
              <li>Upload a CSV/PDF or enter a transaction manually</li>
              <li>Review and confirm the import</li>
              <li>Drag items into categories — charts update live</li>
            </ol>
            <Link
              href="/categories"
              className="mt-4 inline-block text-sm font-medium text-secondary hover:underline"
            >
              Or open Categories →
            </Link>
          </div>
          <DashboardAddPanel
            recentImports={data.recentImports}
            categories={categories}
          />
        </div>
      ) : (
        <>
          <UncategorizedBanner count={data.uncategorizedCount} />
          <MetricCards
            income={data.income}
            spent={data.spent}
            balance={data.balance}
          />
          <div className="grid gap-6 lg:grid-cols-2">
            <SpendingDonut
              segments={data.segments}
              total={data.spent}
              month={data.month}
              onMonthChange={refresh}
              onSegmentClick={(seg) => {
                if (seg.id) router.push(`/transactions?category=${seg.id}`);
              }}
              live
            />
            <DashboardAddPanel
              recentImports={data.recentImports}
              categories={categories}
            />
          </div>
        </>
      )}
    </div>
  );
}
