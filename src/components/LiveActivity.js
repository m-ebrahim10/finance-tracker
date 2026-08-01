"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import TransactionRow from "@/components/TransactionRow";
import SpendingDonut from "@/components/SpendingDonut";
import Toast, { useToast } from "@/components/Toast";
import { formatMoney } from "@/lib/format";
import { onDataChanged } from "@/lib/live";

export default function LiveActivity({
  initial,
  categories,
  uncategorizedCategoryId,
  initialCategoryId = "",
}) {
  const { toast, showToast, dismissToast } = useToast();
  const [data, setData] = useState(initial);
  const [categoryId, setCategoryId] = useState(initialCategoryId || "");
  const [typeFilter, setTypeFilter] = useState("");
  const [query, setQuery] = useState("");
  const [uncategorizedOnly, setUncategorizedOnly] = useState(false);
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

  useEffect(() => onDataChanged(() => refresh()), [refresh]);

  useEffect(() => {
    if (initialCategoryId) setCategoryId(initialCategoryId);
  }, [initialCategoryId]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.transactions.filter((t) => {
      if (categoryId && t.categoryId !== categoryId) return false;
      if (typeFilter && t.type !== typeFilter) return false;
      if (uncategorizedOnly) {
        const isUncat =
          !t.categoryId ||
          t.categoryId === uncategorizedCategoryId ||
          t.category?.name === "Uncategorized";
        if (!isUncat) return false;
      }
      if (q && !t.description.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [
    data.transactions,
    categoryId,
    typeFilter,
    uncategorizedOnly,
    query,
    uncategorizedCategoryId,
  ]);

  function clearFilters() {
    setCategoryId("");
    setTypeFilter("");
    setQuery("");
    setUncategorizedOnly(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-primary">Activity</h1>
          <p className="mt-2 text-slate-500">
            Search, edit, and filter spending
            {loading ? " · updating…" : ""}.
          </p>
        </div>
        <input
          type="month"
          value={data.month}
          onChange={(e) => refresh(e.target.value)}
          className="rounded-md border border-border bg-white px-3 py-2 text-sm"
        />
      </div>

      {data.transactionCount === 0 ? (
        <div className="ft-card px-6 py-12 text-center">
          <p className="text-lg font-semibold text-primary">No activity this month</p>
          <p className="mt-2 text-sm text-slate-500">
            Import a statement or add a transaction manually, then categorize.
          </p>
          <Link
            href="/"
            className="mt-4 inline-block rounded-md bg-primary px-4 py-2 text-sm font-medium text-white"
          >
            Go to Overview
          </Link>
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <Metric label="Spent" value={formatMoney(data.spent)} tone="text-tertiary" />
            <Metric label="Income" value={formatMoney(data.income)} tone="text-secondary" />
            <Metric label="Balance" value={formatMoney(data.balance)} tone="text-primary" />
          </div>

          <div className="grid gap-6 lg:grid-cols-5">
            <div className="lg:col-span-2">
              <SpendingDonut
                segments={data.segments}
                total={data.spent}
                month={data.month}
                onMonthChange={refresh}
                onSegmentClick={(seg) => {
                  setCategoryId(seg.id || "");
                  setUncategorizedOnly(false);
                  showToast({
                    message: `Filtered to ${seg.name}`,
                    actionLabel: "Clear",
                    onAction: clearFilters,
                  });
                }}
                live
              />
            </div>

            <div className="ft-card overflow-hidden lg:col-span-3">
              <div className="space-y-3 border-b border-border px-4 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-semibold text-primary">
                    Transactions{" "}
                    <span className="text-sm font-normal text-slate-400">
                      ({rows.length})
                    </span>
                  </h2>
                  {(categoryId || typeFilter || query || uncategorizedOnly) && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="text-xs font-medium text-secondary hover:underline"
                    >
                      Clear filters
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search merchants…"
                    className="min-w-[10rem] flex-1 rounded-md border border-border px-3 py-1.5 text-sm"
                  />
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="rounded-md border border-border px-2 py-1.5 text-sm"
                  >
                    <option value="">All categories</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value)}
                    className="rounded-md border border-border px-2 py-1.5 text-sm"
                  >
                    <option value="">In & out</option>
                    <option value="debit">Payments</option>
                    <option value="credit">Deposits</option>
                  </select>
                  <label className="flex items-center gap-1.5 rounded-md border border-border px-2 py-1.5 text-xs text-slate-600">
                    <input
                      type="checkbox"
                      checked={uncategorizedOnly}
                      onChange={(e) => {
                        setUncategorizedOnly(e.target.checked);
                        if (e.target.checked) setCategoryId("");
                      }}
                    />
                    Uncategorized
                  </label>
                </div>
              </div>

              <div className="max-h-[min(28rem,55vh)] overflow-auto">
                <table className="min-w-full text-left text-sm">
                  <thead className="sticky top-0 z-10 border-b border-border bg-white text-slate-500 shadow-sm">
                    <tr>
                      <th className="px-3 py-3">Date</th>
                      <th className="px-3 py-3">Description</th>
                      <th className="px-3 py-3">Amount</th>
                      <th className="px-3 py-3">Category</th>
                      <th className="px-3 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((t) => (
                      <TransactionRow
                        key={t.id}
                        transaction={t}
                        categories={categories}
                        onUpdated={() => refresh()}
                        onDeleted={() => {
                          showToast({ message: "Transaction deleted" });
                          refresh();
                        }}
                      />
                    ))}
                    {rows.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-3 py-8 text-center text-slate-500">
                          No matches. Try clearing filters or{" "}
                          <Link href="/" className="text-secondary underline">
                            add transactions
                          </Link>
                          .
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}

      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}

function Metric({ label, value, tone }) {
  return (
    <div className="ft-card p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </p>
      <p className={`mt-1 text-2xl font-bold ${tone}`}>{value}</p>
    </div>
  );
}
