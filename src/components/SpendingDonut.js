"use client";

import { formatMoney } from "@/lib/format";

const FALLBACK_COLORS = ["#0f172a", "#10b981", "#475569", "#94a3b8", "#64748b", "#34d399"];

export default function SpendingDonut({
  segments,
  total,
  month,
  onMonthChange,
  onSegmentClick,
  live = false,
}) {
  const data =
    segments.length > 0
      ? segments
      : [{ name: "No spend yet", amount: 1, color: "#e2e8f0", pct: 100 }];

  const radius = 54;
  const stroke = 18;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  const arcs = data.map((seg, i) => {
    const pct = seg.pct / 100;
    const length = circumference * pct;
    const dashOffset = -offset;
    offset += length;
    return {
      ...seg,
      color: seg.color || FALLBACK_COLORS[i % FALLBACK_COLORS.length],
      dasharray: `${length} ${circumference - length}`,
      dashOffset,
    };
  });

  return (
    <div className="ft-card flex h-full flex-col p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-primary">Spending by Category</h2>
        {live ? (
          <input
            type="month"
            value={month}
            onChange={(e) => onMonthChange?.(e.target.value)}
            className="rounded-md border border-border bg-white px-2.5 py-1.5 text-sm text-slate-600"
          />
        ) : (
          <form>
            <label className="sr-only" htmlFor="month">
              Month
            </label>
            <input
              id="month"
              type="month"
              name="month"
              defaultValue={month}
              onChange={(e) => e.target.form?.requestSubmit()}
              className="rounded-md border border-border bg-white px-2.5 py-1.5 text-sm text-slate-600"
            />
          </form>
        )}
      </div>

      <div className="mt-6 flex flex-1 flex-col items-center gap-8 lg:flex-row lg:items-center">
        <div className="relative shrink-0">
          <svg width="160" height="160" viewBox="0 0 140 140" className="-rotate-90">
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke="#f1f5f9"
              strokeWidth={stroke}
            />
            {arcs.map((arc) => (
              <circle
                key={arc.name}
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={arc.color}
                strokeWidth={stroke}
                strokeDasharray={arc.dasharray}
                strokeDashoffset={arc.dashOffset}
                strokeLinecap="butt"
                className="transition-all duration-500"
              />
            ))}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              Total
            </p>
            <p className="text-lg font-bold text-primary">
              {segments.length === 0 ? "R0" : formatMoney(total).replace(/\.00$/, "")}
            </p>
          </div>
        </div>

        <ul className="w-full space-y-3">
          {segments.length === 0 ? (
            <li className="text-sm text-slate-500">
              Import and categorize transactions to see a breakdown.
            </li>
          ) : (
            segments.map((seg, i) => (
              <li key={seg.name}>
                <button
                  type="button"
                  disabled={!onSegmentClick || !seg.id}
                  onClick={() => onSegmentClick?.(seg)}
                  className={`flex w-full items-center justify-between gap-3 rounded-md px-1 py-1 text-left text-sm transition ${
                    onSegmentClick && seg.id
                      ? "hover:bg-slate-50 cursor-pointer"
                      : "cursor-default"
                  }`}
                >
                  <span className="flex items-center gap-2 text-slate-700">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{
                        backgroundColor:
                          seg.color || FALLBACK_COLORS[i % FALLBACK_COLORS.length],
                      }}
                    />
                    {seg.name}
                  </span>
                  <span className="tabular-nums text-slate-500">
                    {formatMoney(seg.amount)}{" "}
                    <span className="text-slate-400">({Math.round(seg.pct)}%)</span>
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}
