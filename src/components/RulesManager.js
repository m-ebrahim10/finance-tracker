"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function RulesManager({ initialRules, categories }) {
  const router = useRouter();
  const [pattern, setPattern] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id || "");
  const [matchType, setMatchType] = useState("contains");
  const [priority, setPriority] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleCreate(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/rules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pattern, categoryId, matchType, priority }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create rule");
      setPattern("");
      router.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/rules/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Delete failed");
      }
      router.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-primary">Rules</h1>
        <p className="mt-2 max-w-2xl text-slate-500">
          Rules run before AI. Higher priority wins. Example: pattern{" "}
          <code className="rounded bg-slate-100 px-1">Uber</code> → Going Out.
        </p>
      </div>

      <form onSubmit={handleCreate} className="ft-card grid gap-3 p-5 sm:grid-cols-2">
        <label className="text-sm sm:col-span-2">
          <span className="font-medium text-slate-700">Pattern</span>
          <input
            value={pattern}
            onChange={(e) => setPattern(e.target.value)}
            placeholder="e.g. Checkers"
            required
            className="mt-1 w-full rounded-md border border-border px-3 py-2"
          />
        </label>
        <label className="text-sm">
          <span className="font-medium text-slate-700">Category</span>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="mt-1 w-full rounded-md border border-border px-3 py-2"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="font-medium text-slate-700">Match type</span>
          <select
            value={matchType}
            onChange={(e) => setMatchType(e.target.value)}
            className="mt-1 w-full rounded-md border border-border px-3 py-2"
          >
            <option value="contains">contains</option>
            <option value="regex">regex</option>
          </select>
        </label>
        <label className="text-sm">
          <span className="font-medium text-slate-700">Priority</span>
          <input
            type="number"
            value={priority}
            onChange={(e) => setPriority(Number(e.target.value))}
            className="mt-1 w-full rounded-md border border-border px-3 py-2"
          />
        </label>
        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={busy}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
          >
            Add rule
          </button>
        </div>
      </form>

      {error && (
        <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
          {error}
        </p>
      )}

      <ul className="space-y-2">
        {initialRules.map((rule) => (
          <li
            key={rule.id}
            className="ft-card flex flex-wrap items-center justify-between gap-3 p-4"
          >
            <div>
              <p className="font-medium text-primary">
                <span className="text-slate-500">{rule.matchType}</span>{" "}
                &quot;{rule.pattern}&quot; → {rule.category.name}
              </p>
              <p className="text-sm text-slate-500">priority {rule.priority}</p>
            </div>
            <button
              type="button"
              onClick={() => handleDelete(rule.id)}
              className="rounded-md border border-border px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100"
            >
              Delete
            </button>
          </li>
        ))}
        {initialRules.length === 0 && (
          <li className="ft-card p-5 text-sm text-slate-500">
            No rules yet. Add one above, or create from a transaction with &quot;Save as
            rule&quot;.
          </li>
        )}
      </ul>
    </div>
  );
}
