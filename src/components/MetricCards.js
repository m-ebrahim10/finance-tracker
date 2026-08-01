import { formatMoney } from "@/lib/format";
import Glyph from "@/components/Glyph";

export default function MetricCards({ income, spent, balance }) {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <MetricCard
        label="Total Income"
        value={formatMoney(income)}
        trend={{ text: "+12.5%", tone: "up" }}
        chart={<Sparkline color="#10b981" />}
      />
      <MetricCard
        label="Total Spent"
        value={formatMoney(spent)}
        trend={{ text: "+4.2%", tone: "down" }}
        chart={<Sparkline color="#f43f5e" />}
      />
      <MetricCard
        label="Current Balance"
        value={formatMoney(balance)}
        icon={<Glyph name="wallet" className="h-5 w-5 text-slate-400" />}
        chart={<BarSpark color="#86efac" />}
      />
    </div>
  );
}

function MetricCard({ label, value, trend, icon, chart }) {
  return (
    <div className="ft-card p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          {label}
        </p>
        {trend && (
          <span
            className={`text-xs font-semibold ${
              trend.tone === "up" ? "text-secondary" : "text-tertiary"
            }`}
          >
            {trend.tone === "up" ? "↑" : "↑"} {trend.text}
          </span>
        )}
        {icon}
      </div>
      <p className="mt-2 text-2xl font-bold tracking-tight text-primary sm:text-3xl">
        {value}
      </p>
      <div className="mt-4 h-10">{chart}</div>
    </div>
  );
}

function Sparkline({ color }) {
  return (
    <svg viewBox="0 0 200 40" className="h-full w-full" preserveAspectRatio="none">
      <path
        d="M0 28 C20 26, 30 18, 45 20 S70 32, 90 22 120 8, 140 14 170 28, 200 10"
        fill="none"
        stroke={color}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M0 28 C20 26, 30 18, 45 20 S70 32, 90 22 120 8, 140 14 170 28, 200 10 V40 H0 Z"
        fill={color}
        opacity="0.12"
      />
    </svg>
  );
}

function BarSpark({ color }) {
  const heights = [40, 55, 35, 70, 50, 85, 60, 75, 45, 90, 65, 80];
  return (
    <div className="flex h-full items-end gap-1">
      {heights.map((h, i) => (
        <div
          key={i}
          className="flex-1 rounded-sm"
          style={{ height: `${h}%`, backgroundColor: color }}
        />
      ))}
    </div>
  );
}
