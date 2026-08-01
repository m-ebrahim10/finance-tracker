"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Glyph from "@/components/Glyph";
import {
  categoryGlyph,
  formatMoney,
  formatShortDate,
  merchantGlyph,
} from "@/lib/format";
import { notifyDataChanged } from "@/lib/live";
import Toast, { useToast } from "@/components/Toast";

export default function CategorizationWorkspace({
  uncategorized,
  categories: initialCategories,
  categoryStats,
  categorizedByCategory: initialCategorized = {},
}) {
  const router = useRouter();
  const { toast, showToast, dismissToast } = useToast();
  const [categories, setCategories] = useState(initialCategories);
  const [items, setItems] = useState(uncategorized);
  const [stats, setStats] = useState(categoryStats);
  const [byCategory, setByCategory] = useState(initialCategorized);
  const [selected, setSelected] = useState(() => new Set());
  const [bulkCategoryId, setBulkCategoryId] = useState("");
  const [expandedId, setExpandedId] = useState(null);
  const [draggingId, setDraggingId] = useState(null);
  const [overId, setOverId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [editColor, setEditColor] = useState("#64748b");
  const [error, setError] = useState("");

  const uncategorizedKey = uncategorized.map((t) => t.id).join(",");
  const statsKey = JSON.stringify(categoryStats);
  const categoriesKey = initialCategories
    .map((c) => `${c.id}:${c.name}:${c.color}`)
    .join("|");
  const categorizedKey = JSON.stringify(
    Object.fromEntries(
      Object.entries(initialCategorized).map(([k, v]) => [k, v.map((t) => t.id)])
    )
  );

  useEffect(() => {
    setCategories(initialCategories);
  }, [categoriesKey, initialCategories]);

  useEffect(() => {
    setItems(uncategorized);
    setStats(categoryStats);
    setByCategory(initialCategorized);
    setSelected(new Set());
  }, [
    uncategorizedKey,
    statsKey,
    categorizedKey,
    uncategorized,
    categoryStats,
    initialCategorized,
  ]);

  const dropCategories = useMemo(
    () => categories.filter((c) => c.name !== "Uncategorized"),
    [categories]
  );

  useEffect(() => {
    if (!bulkCategoryId && dropCategories[0]) {
      setBulkCategoryId(dropCategories[0].id);
    }
  }, [bulkCategoryId, dropCategories]);

  const pendingTotal = items.reduce((s, t) => s + t.amount, 0);
  const categorizedTotal = Object.values(stats).reduce(
    (s, c) => s + (c.total || 0),
    0
  );
  const allCount =
    items.length + Object.values(stats).reduce((s, c) => s + c.count, 0);
  const doneCount = allCount - items.length;
  const pct = allCount === 0 ? 100 : Math.round((doneCount / allCount) * 100);

  function offerRuleToast(tx, categoryId, suggestedPattern) {
    const cat = categories.find((c) => c.id === categoryId);
    if (!suggestedPattern || !cat) return;
    showToast({
      message: `Categorized “${tx.description.slice(0, 28)}”. Always map “${suggestedPattern}” → ${cat.name}?`,
      actionLabel: "Save rule",
      duration: 8000,
      onAction: async () => {
        await fetch(`/api/transactions/${tx.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ categoryId, saveAsRule: true }),
        });
        showToast({ message: `Rule saved for “${suggestedPattern}”` });
      },
    });
  }

  async function assignCategory(transactionId, categoryId) {
    const tx = items.find((t) => t.id === transactionId);
    if (!tx) return;

    setBusy(true);
    setError("");
    setItems((prev) => prev.filter((t) => t.id !== transactionId));
    setSelected((prev) => {
      const next = new Set(prev);
      next.delete(transactionId);
      return next;
    });
    setStats((prev) => {
      const cur = prev[categoryId] || { count: 0, total: 0 };
      return {
        ...prev,
        [categoryId]: {
          count: cur.count + 1,
          total: (cur.total || 0) + tx.amount,
        },
      };
    });
    setByCategory((prev) => ({
      ...prev,
      [categoryId]: [tx, ...(prev[categoryId] || [])],
    }));

    try {
      const res = await fetch(`/api/transactions/${transactionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categoryId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      offerRuleToast(tx, categoryId, data.suggestedPattern);
      notifyDataChanged();
      router.refresh();
    } catch (err) {
      setError(err.message);
      setItems((prev) => [tx, ...prev]);
      setStats((prev) => {
        const cur = prev[categoryId] || { count: 1, total: 0 };
        return {
          ...prev,
          [categoryId]: {
            count: Math.max(0, cur.count - 1),
            total: Math.max(0, (cur.total || 0) - tx.amount),
          },
        };
      });
      setByCategory((prev) => ({
        ...prev,
        [categoryId]: (prev[categoryId] || []).filter((t) => t.id !== tx.id),
      }));
    } finally {
      setBusy(false);
      setDraggingId(null);
      setOverId(null);
    }
  }

  async function assignBulk() {
    if (!bulkCategoryId || selected.size === 0) return;
    const ids = [...selected];
    const txs = items.filter((t) => ids.includes(t.id));
    if (txs.length === 0) return;

    setBusy(true);
    setError("");
    setItems((prev) => prev.filter((t) => !ids.includes(t.id)));
    setSelected(new Set());
    const addTotal = txs.reduce((s, t) => s + t.amount, 0);
    setStats((prev) => {
      const cur = prev[bulkCategoryId] || { count: 0, total: 0 };
      return {
        ...prev,
        [bulkCategoryId]: {
          count: cur.count + txs.length,
          total: (cur.total || 0) + addTotal,
        },
      };
    });
    setByCategory((prev) => ({
      ...prev,
      [bulkCategoryId]: [...txs, ...(prev[bulkCategoryId] || [])],
    }));

    try {
      const results = await Promise.all(
        txs.map((tx) =>
          fetch(`/api/transactions/${tx.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ categoryId: bulkCategoryId }),
          }).then((r) => r.json().then((data) => ({ ok: r.ok, data, tx })))
        )
      );
      const failed = results.filter((r) => !r.ok);
      if (failed.length) {
        throw new Error(failed[0].data.error || "Some updates failed");
      }
      showToast({
        message: `Moved ${txs.length} to ${
          categories.find((c) => c.id === bulkCategoryId)?.name || "category"
        }`,
      });
      notifyDataChanged();
      router.refresh();
    } catch (err) {
      setError(err.message);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  function toggleSelected(id) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function moveBack(tx, categoryId) {
    setBusy(true);
    setError("");
    setByCategory((prev) => ({
      ...prev,
      [categoryId]: (prev[categoryId] || []).filter((t) => t.id !== tx.id),
    }));
    setStats((prev) => {
      const cur = prev[categoryId] || { count: 1, total: 0 };
      return {
        ...prev,
        [categoryId]: {
          count: Math.max(0, cur.count - 1),
          total: Math.max(0, (cur.total || 0) - tx.amount),
        },
      };
    });
    setItems((prev) => [tx, ...prev]);

    try {
      const res = await fetch(`/api/transactions/${tx.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clearCategory: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not move back");
      notifyDataChanged();
      router.refresh();
    } catch (err) {
      setError(err.message);
      setItems((prev) => prev.filter((t) => t.id !== tx.id));
      setByCategory((prev) => ({
        ...prev,
        [categoryId]: [tx, ...(prev[categoryId] || [])],
      }));
      setStats((prev) => {
        const cur = prev[categoryId] || { count: 0, total: 0 };
        return {
          ...prev,
          [categoryId]: {
            count: cur.count + 1,
            total: (cur.total || 0) + tx.amount,
          },
        };
      });
    } finally {
      setBusy(false);
    }
  }

  async function createCategory(e) {
    e.preventDefault();
    if (!newName.trim()) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create category");
      setCreating(false);
      setNewName("");
      router.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function startEdit(cat) {
    setEditingId(cat.id);
    setEditName(cat.name);
    setEditColor(cat.color || "#64748b");
    setError("");
  }

  async function saveEdit(e) {
    e.preventDefault();
    if (!editingId || !editName.trim()) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/categories/${editingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editName.trim(), color: editColor }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not update category");
      setCategories((prev) =>
        prev.map((c) => (c.id === editingId ? data.category : c))
      );
      setEditingId(null);
      notifyDataChanged();
      router.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function deleteCategory(cat) {
    if (
      !window.confirm(
        `Delete "${cat.name}"? Transactions in this category will move to Uncategorized.`
      )
    ) {
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/categories/${cat.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not delete category");
      setEditingId(null);
      notifyDataChanged();
      router.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="flex flex-col gap-6 lg:flex-row">
        <aside className="ft-card w-full shrink-0 p-5 lg:w-[30%]">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-primary">Uncategorized</h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              {items.length} items
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Drag, or select several and assign in bulk.
          </p>

          {items.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-slate-50 p-2">
              <label className="flex items-center gap-1.5 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={selected.size > 0 && selected.size === items.length}
                  onChange={(e) => {
                    if (e.target.checked) setSelected(new Set(items.map((t) => t.id)));
                    else setSelected(new Set());
                  }}
                />
                Select all
              </label>
              {selected.size > 0 && (
                <>
                  <select
                    value={bulkCategoryId}
                    onChange={(e) => setBulkCategoryId(e.target.value)}
                    className="rounded-md border border-border bg-white px-2 py-1 text-xs"
                  >
                    {dropCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={assignBulk}
                    className="rounded-md bg-primary px-2.5 py-1 text-xs font-medium text-white disabled:opacity-50"
                  >
                    Assign {selected.size}
                  </button>
                </>
              )}
            </div>
          )}

          <ul className="mt-4 max-h-[min(70vh,640px)] space-y-2 overflow-y-auto pr-1">
            {items.length === 0 ? (
              <li className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-slate-500">
                All caught up — nothing left to sort.
              </li>
            ) : (
              items.map((tx) => (
                <li
                  key={tx.id}
                  draggable={!busy}
                  onDragStart={(e) => {
                    setDraggingId(tx.id);
                    e.dataTransfer.setData("text/plain", tx.id);
                    e.dataTransfer.effectAllowed = "move";
                  }}
                  onDragEnd={() => {
                    setDraggingId(null);
                    setOverId(null);
                  }}
                  className={`flex cursor-grab items-center gap-2 rounded-xl border bg-white px-3 py-3 active:cursor-grabbing ${
                    selected.has(tx.id)
                      ? "border-secondary bg-emerald-50/40"
                      : "border-border"
                  } ${draggingId === tx.id ? "opacity-50" : ""}`}
                >
                  <input
                    type="checkbox"
                    checked={selected.has(tx.id)}
                    onChange={() => toggleSelected(tx.id)}
                    onClick={(e) => e.stopPropagation()}
                    className="shrink-0"
                  />
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                    <Glyph name={merchantGlyph(tx.description)} className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-primary">
                      {tx.description}
                    </p>
                    <p className="text-xs text-slate-400">
                      {formatShortDate(tx.date)}
                    </p>
                  </div>
                  <p className="shrink-0 text-sm font-semibold tabular-nums text-primary">
                    {formatMoney(tx.amount, { type: tx.type })}
                  </p>
                </li>
              ))
            )}
          </ul>
        </aside>

        <section className="min-w-0 flex-1 space-y-5">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-primary sm:text-3xl">
              Categorization Workspace
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Drop transactions into zones — open any category to see what&apos;s inside.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {dropCategories.map((cat) => {
              const s = stats[cat.id] || { count: 0, total: 0 };
              const active = overId === cat.id;
              const isEditing = editingId === cat.id;
              const isOpen = expandedId === cat.id;
              const members = byCategory[cat.id] || [];

              if (isEditing) {
                return (
                  <form
                    key={cat.id}
                    onSubmit={saveEdit}
                    className="rounded-xl border border-primary bg-white p-4"
                  >
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Edit category
                    </p>
                    <label className="mt-3 block text-sm">
                      <span className="text-slate-600">Name</span>
                      <input
                        autoFocus
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="mt-1 w-full rounded-md border border-border px-3 py-2 text-sm"
                      />
                    </label>
                    <label className="mt-3 flex items-center gap-3 text-sm">
                      <span className="text-slate-600">Color</span>
                      <input
                        type="color"
                        value={editColor}
                        onChange={(e) => setEditColor(e.target.value)}
                        className="h-9 w-12 cursor-pointer rounded border border-border bg-white p-1"
                      />
                    </label>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        type="submit"
                        disabled={busy || !editName.trim()}
                        className="rounded-md bg-primary px-3 py-2 text-sm font-medium text-white disabled:opacity-60"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-md border border-border bg-white px-3 py-2 text-sm"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteCategory(cat)}
                        disabled={busy}
                        className="ml-auto rounded-md border border-rose-200 px-3 py-2 text-sm text-tertiary hover:bg-rose-50"
                      >
                        Delete
                      </button>
                    </div>
                  </form>
                );
              }

              return (
                <div
                  key={cat.id}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = "move";
                    setOverId(cat.id);
                  }}
                  onDragLeave={() => setOverId((id) => (id === cat.id ? null : id))}
                  onDrop={(e) => {
                    e.preventDefault();
                    const id = draggingId || e.dataTransfer.getData("text/plain");
                    if (id) assignCategory(id, cat.id);
                  }}
                  className={`rounded-xl border border-dashed p-4 transition ${
                    active
                      ? "border-secondary bg-emerald-50"
                      : "border-slate-300 bg-white"
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-white"
                      style={{ backgroundColor: cat.color || "#64748b" }}
                    >
                      <Glyph name={categoryGlyph(cat.name)} className="h-4 w-4" />
                    </span>
                    <p className="font-semibold text-primary">{cat.name}</p>
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                      {s.count}
                    </span>
                    <button
                      type="button"
                      onClick={() => startEdit(cat)}
                      className="ml-auto flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-primary"
                      title="Edit category"
                    >
                      <Glyph name="pencil" className="h-4 w-4" />
                    </button>
                  </div>

                  {!isOpen && (
                    <div
                      className={`ft-dropzone mt-4 flex flex-col items-center justify-center gap-1 py-6 ${
                        active ? "ft-dropzone-active" : ""
                      }`}
                    >
                      <Glyph name="plus" className="h-5 w-5 text-slate-400" />
                      <p className="text-sm text-slate-500">Drop here</p>
                    </div>
                  )}

                  {isOpen && (
                    <ul className="mt-4 max-h-48 space-y-2 overflow-y-auto">
                      {members.length === 0 ? (
                        <li className="rounded-lg border border-dashed border-border px-3 py-4 text-center text-xs text-slate-500">
                          Empty — drop a transaction here.
                        </li>
                      ) : (
                        members.map((tx) => (
                          <li
                            key={tx.id}
                            className="flex items-center gap-2 rounded-lg border border-border bg-slate-50 px-2.5 py-2"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-semibold text-primary">
                                {tx.description}
                              </p>
                              <p className="text-[10px] text-slate-400">
                                {formatShortDate(tx.date)} ·{" "}
                                {formatMoney(tx.amount, { type: tx.type })}
                              </p>
                            </div>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => moveBack(tx, cat.id)}
                              className="shrink-0 rounded-md px-2 py-1 text-[10px] font-medium text-slate-500 hover:bg-white hover:text-primary"
                              title="Move back to uncategorized"
                            >
                              Undo
                            </button>
                          </li>
                        ))
                      )}
                    </ul>
                  )}

                  <div className="mt-4 flex items-center justify-between gap-2">
                    <div className="text-sm">
                      <span className="text-slate-500">Total </span>
                      <span className="font-semibold tabular-nums text-primary">
                        {formatMoney(s.total || 0)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedId((id) => (id === cat.id ? null : cat.id))
                      }
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                        isOpen
                          ? "bg-primary text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {isOpen ? "Hide items" : `View items (${s.count})`}
                    </button>
                  </div>
                </div>
              );
            })}

            <div className="flex min-h-[220px] flex-col items-center justify-center rounded-xl bg-slate-100 p-4">
              {creating ? (
                <form onSubmit={createCategory} className="w-full space-y-3">
                  <input
                    autoFocus
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Category name"
                    className="w-full rounded-md border border-border bg-white px-3 py-2 text-sm"
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={busy}
                      className="flex-1 rounded-md bg-primary px-3 py-2 text-sm font-medium text-white"
                    >
                      Create
                    </button>
                    <button
                      type="button"
                      onClick={() => setCreating(false)}
                      className="rounded-md border border-border bg-white px-3 py-2 text-sm"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setCreating(true)}
                  className="flex flex-col items-center gap-2 text-slate-500 hover:text-primary"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-slate-500 shadow-sm">
                    <Glyph name="list" className="h-6 w-6" />
                  </span>
                  <span className="text-sm font-semibold">Create New Category</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-4 rounded-xl bg-primary px-5 py-4 text-white sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-semibold">Efficiency Pulse</p>
              <p className="mt-0.5 text-sm text-slate-300">
                You&apos;ve categorized {pct}% of your transactions. Keep it up!
              </p>
            </div>
            <div className="flex gap-8">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  Categorized
                </p>
                <p className="text-lg font-bold tabular-nums">
                  {formatMoney(categorizedTotal)}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  Pending
                </p>
                <p className="text-lg font-bold tabular-nums">
                  {formatMoney(pendingTotal)}
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>

      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}
