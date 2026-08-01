"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { applyCsvMapping } from "@/lib/parseCsv";
import {
  clearPendingImport,
  peekPendingImport,
} from "@/components/DashboardImport";
import { notifyDataChanged } from "@/lib/live";

export default function UploadReview({ categories }) {
  const router = useRouter();
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [rows, setRows] = useState([]);
  const [mapping, setMapping] = useState(null);

  useEffect(() => {
    const pending = peekPendingImport();
    if (!pending) return;
    setResult(pending);
    setRows(pending.rows || []);
    setMapping(pending.mapping || null);
  }, []);

  const includedCount = useMemo(
    () => rows.filter((r) => r.include !== false).length,
    [rows]
  );

  async function handleParse(event) {
    event.preventDefault();
    setError("");
    if (!file) {
      setError("Choose a PDF or CSV file first.");
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/import/parse", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Parse failed");

      clearPendingImport();
      setResult(data);
      setRows(data.rows || []);
      setMapping(data.mapping || null);
    } catch (err) {
      setError(err.message);
      setResult(null);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }

  function updateRow(id, patch) {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }

  function remapCsv(nextMapping) {
    setMapping(nextMapping);
    if (!result?.rawData) return;
    const remapped = applyCsvMapping(result.rawData, nextMapping);
    setRows(remapped);
  }

  async function handleCommit() {
    if (!result?.batchId) return;
    setCommitting(true);
    setError("");
    try {
      const res = await fetch("/api/import/commit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ batchId: result.batchId, rows }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      clearPendingImport();
      notifyDataChanged();
      const skipped = data.skippedDuplicates || 0;
      if (data.imported === 0 && skipped > 0) {
        setError(
          `Skipped ${skipped} duplicate row${skipped === 1 ? "" : "s"} — nothing new to import.`
        );
        return;
      }
      router.push(
        skipped > 0
          ? `/categories?imported=${data.imported}&skipped=${skipped}`
          : "/categories"
      );
      router.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setCommitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleParse} className="ft-card space-y-4 p-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-primary">Upload statement</h1>
          <p className="mt-2 text-slate-500">
            PDF or CSV. We extract rows for you to review — nothing is saved until you confirm.
          </p>
        </div>

        <label className="block">
          <span className="text-sm font-medium text-slate-700">Statement file</span>
          <input
            type="file"
            accept=".pdf,.csv,.txt"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="mt-2 block w-full text-sm text-slate-700 file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-2 file:text-sm file:text-white"
          />
        </label>

        <button
          type="submit"
          disabled={loading}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
        >
          {loading ? "Parsing…" : "Parse file"}
        </button>
      </form>

      {error && (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {result && (
        <section className="space-y-4">
          <div className="ft-card space-y-2 p-5">
            <p className="text-sm text-slate-500">
              {result.fileName} · {result.source.toUpperCase()} · batch {result.batchId.slice(0, 8)}
            </p>
            <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
              {(result.notes || []).map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </div>

          {result.source === "csv" && mapping && result.headers && (
            <div className="ft-card grid gap-3 p-5 sm:grid-cols-2">
              <p className="sm:col-span-2 text-sm font-medium text-primary">
                Column mapping (fix if auto-detect missed)
              </p>
              {[
                ["date", "Date"],
                ["description", "Description"],
                ["amount", "Amount"],
                ["debit", "Debit"],
                ["credit", "Credit"],
              ].map(([key, label]) => (
                <label key={key} className="text-sm">
                  <span className="text-slate-600">{label}</span>
                  <select
                    className="mt-1 w-full rounded-md border border-border bg-white px-2 py-1.5"
                    value={mapping[key] || ""}
                    onChange={(e) =>
                      remapCsv({ ...mapping, [key]: e.target.value || null })
                    }
                  >
                    <option value="">—</option>
                    {result.headers.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          )}

          <div className="ft-card overflow-x-auto p-2">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-border text-slate-500">
                <tr>
                  <th className="px-3 py-2">Keep</th>
                  <th className="px-3 py-2">Date</th>
                  <th className="px-3 py-2">Description</th>
                  <th className="px-3 py-2">Amount</th>
                  <th className="px-3 py-2">Type</th>
                  <th className="px-3 py-2">Category</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="border-b border-slate-100 align-top">
                    <td className="px-3 py-2">
                      <input
                        type="checkbox"
                        checked={row.include !== false}
                        onChange={(e) => updateRow(row.id, { include: e.target.checked })}
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="date"
                        value={row.date}
                        onChange={(e) => updateRow(row.id, { date: e.target.value })}
                        className="w-36 rounded border border-border px-1 py-1"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        value={row.description}
                        onChange={(e) =>
                          updateRow(row.id, { description: e.target.value })
                        }
                        className="min-w-56 w-full rounded border border-border px-2 py-1"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        step="0.01"
                        value={row.amount}
                        onChange={(e) =>
                          updateRow(row.id, { amount: Number(e.target.value) })
                        }
                        className="w-28 rounded border border-border px-2 py-1"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <select
                        value={row.type}
                        onChange={(e) => updateRow(row.id, { type: e.target.value })}
                        className="rounded border border-border px-2 py-1"
                      >
                        <option value="debit">debit</option>
                        <option value="credit">credit</option>
                      </select>
                    </td>
                    <td className="px-3 py-2">
                      <select
                        value={row.categoryId || ""}
                        onChange={(e) =>
                          updateRow(row.id, {
                            categoryId: e.target.value || null,
                            categorizedBy: e.target.value ? "manual" : "none",
                          })
                        }
                        className="max-w-40 rounded border border-border px-2 py-1"
                      >
                        <option value="">Auto</option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-3 py-6 text-center text-slate-500">
                      No rows to review. Try a CSV export if the PDF didn&apos;t parse.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCommit}
              disabled={committing || includedCount === 0}
              className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {committing
                ? "Saving…"
                : `Confirm & import ${includedCount} transaction${includedCount === 1 ? "" : "s"}`}
            </button>
            <p className="text-sm text-slate-500">
              Unset categories use your Settings mode (hybrid / rules / manual).
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
