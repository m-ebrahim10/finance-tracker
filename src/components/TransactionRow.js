"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { formatMoney } from "@/lib/format";
import { notifyDataChanged } from "@/lib/live";

export default function TransactionRow({ transaction, categories, onUpdated, onDeleted }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [categoryId, setCategoryId] = useState(transaction.categoryId || "");
  const [date, setDate] = useState(toInputDate(transaction.date));
  const [description, setDescription] = useState(transaction.description);
  const [amount, setAmount] = useState(String(transaction.amount));
  const [type, setType] = useState(transaction.type);
  const [saveAsRule, setSaveAsRule] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    setCategoryId(transaction.categoryId || "");
    setDate(toInputDate(transaction.date));
    setDescription(transaction.description);
    setAmount(String(transaction.amount));
    setType(transaction.type);
  }, [transaction]);

  async function handleSaveCategory() {
    if (!categoryId) return;
    setBusy(true);
    setMessage("");
    try {
      const res = await fetch(`/api/transactions/${transaction.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categoryId, saveAsRule }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      setMessage(data.rule ? `Saved + rule "${data.rule.pattern}"` : "Updated");
      setSaveAsRule(false);
      notifyDataChanged();
      onUpdated?.(data.transaction);
      router.refresh();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const res = await fetch(`/api/transactions/${transaction.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          description,
          amount: Number(amount),
          type,
          categoryId: categoryId || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      setEditing(false);
      setMessage("Saved");
      notifyDataChanged();
      onUpdated?.(data.transaction);
      router.refresh();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm("Delete this transaction? This cannot be undone.")) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/transactions/${transaction.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Delete failed");
      notifyDataChanged();
      onDeleted?.(transaction.id);
      router.refresh();
    } catch (err) {
      setMessage(err.message);
      setBusy(false);
    }
  }

  if (editing) {
    return (
      <tr className="border-b border-slate-100 bg-slate-50/80">
        <td colSpan={5} className="px-3 py-4">
          <form onSubmit={handleSaveEdit} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <label className="text-xs text-slate-600">
              Date
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 w-full rounded border border-border px-2 py-1.5 text-sm"
                required
              />
            </label>
            <label className="text-xs text-slate-600 sm:col-span-2">
              Description
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1 w-full rounded border border-border px-2 py-1.5 text-sm"
                required
              />
            </label>
            <label className="text-xs text-slate-600">
              Amount
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="mt-1 w-full rounded border border-border px-2 py-1.5 text-sm"
                required
              />
            </label>
            <label className="text-xs text-slate-600">
              Type
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="mt-1 w-full rounded border border-border px-2 py-1.5 text-sm"
              >
                <option value="debit">Payment</option>
                <option value="credit">Deposit</option>
              </select>
            </label>
            <label className="text-xs text-slate-600 sm:col-span-2">
              Category
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="mt-1 w-full rounded border border-border px-2 py-1.5 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex flex-wrap items-end gap-2 sm:col-span-2 lg:col-span-3">
              <button
                type="submit"
                disabled={busy}
                className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"
              >
                {busy ? "Saving…" : "Save changes"}
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="rounded-md border border-border px-3 py-1.5 text-xs"
              >
                Cancel
              </button>
              {message && <p className="text-xs text-tertiary">{message}</p>}
            </div>
          </form>
        </td>
      </tr>
    );
  }

  return (
    <tr className="border-b border-slate-100 align-top">
      <td className="whitespace-nowrap px-3 py-3 text-slate-600">{date}</td>
      <td className="px-3 py-3">
        <p className="font-medium text-primary">{transaction.description}</p>
        <p className="text-xs text-slate-500">
          via {transaction.categorizedBy}
          {message ? ` · ${message}` : ""}
        </p>
      </td>
      <td
        className={`whitespace-nowrap px-3 py-3 font-medium ${
          transaction.type === "debit" ? "text-tertiary" : "text-secondary"
        }`}
      >
        {transaction.type === "debit" ? "−" : "+"}
        {formatMoney(transaction.amount)}
      </td>
      <td className="px-3 py-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="rounded border border-border px-2 py-1 text-sm"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-1 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={saveAsRule}
              onChange={(e) => setSaveAsRule(e.target.checked)}
            />
            Rule
          </label>
          <button
            type="button"
            onClick={handleSaveCategory}
            disabled={busy || categoryId === (transaction.categoryId || "")}
            className="rounded-md border border-border px-2 py-1 text-xs text-slate-700 hover:bg-slate-100 disabled:opacity-40"
          >
            Update
          </button>
        </div>
      </td>
      <td className="px-3 py-3">
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="rounded-md px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-primary"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={busy}
            className="rounded-md px-2 py-1 text-xs font-medium text-tertiary hover:bg-rose-50"
          >
            Delete
          </button>
        </div>
      </td>
    </tr>
  );
}

function toInputDate(value) {
  return new Date(value).toISOString().slice(0, 10);
}
