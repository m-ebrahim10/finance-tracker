"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Glyph from "@/components/Glyph";
import { relativeTime } from "@/lib/format";
import { notifyDataChanged } from "@/lib/live";
import { stashPendingImport } from "@/components/DashboardImport";

export default function DashboardAddPanel({ recentImports = [], categories = [] }) {
  const [tab, setTab] = useState("upload");

  return (
    <div className="ft-card flex h-full flex-col p-6">
      <div>
        <h2 className="text-lg font-semibold text-primary">Add transactions</h2>
        <p className="mt-1 text-sm text-slate-500">
          Upload a bank statement, or enter rows by hand.
        </p>
      </div>

      <div className="mt-4 flex gap-1 rounded-lg bg-slate-100 p-1">
        <TabButton active={tab === "upload"} onClick={() => setTab("upload")}>
          Upload file
        </TabButton>
        <TabButton active={tab === "manual"} onClick={() => setTab("manual")}>
          Manual entry
        </TabButton>
      </div>

      <div className="mt-5 flex flex-1 flex-col">
        {tab === "upload" ? (
          <UploadTab recentImports={recentImports} />
        ) : (
          <ManualTab categories={categories} />
        )}
      </div>
    </div>
  );
}

function TabButton({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex-1 rounded-md px-3 py-2 text-sm font-medium transition ${
        active
          ? "bg-white text-primary shadow-sm"
          : "text-slate-500 hover:text-primary"
      }`}
    >
      {children}
    </button>
  );
}

function UploadTab({ recentImports }) {
  const router = useRouter();
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleFile(file) {
    if (!file) return;
    setError("");
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/import/parse", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Parse failed");
      stashPendingImport(data);
      router.push("/upload");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        disabled={loading}
        onClick={() => inputRef.current?.click()}
        onDragEnter={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFile(e.dataTransfer.files?.[0]);
        }}
        className={`ft-dropzone flex flex-1 flex-col items-center justify-center gap-2 px-4 py-10 text-center ${
          dragging ? "ft-dropzone-active" : ""
        }`}
      >
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-slate-400 shadow-sm">
          <Glyph name="cloud" className="h-6 w-6" />
        </span>
        <p className="text-sm font-semibold text-primary">
          {loading ? "Parsing…" : "Click or drag CSV / PDF"}
        </p>
        <p className="text-xs text-slate-400">Maximum file size: 10MB</p>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.csv,.txt"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      {error && <p className="mt-3 text-sm text-tertiary">{error}</p>}

      <div className="mt-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
          Recent imports
        </p>
        {recentImports.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">No imports yet.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {recentImports.map((batch) => (
              <li
                key={batch.id}
                className="flex items-center gap-3 rounded-lg border border-border px-3 py-2.5"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-md bg-slate-100 text-slate-500">
                  <Glyph name="file" className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-primary">
                    {batch.fileName}
                  </p>
                  <p className="text-xs text-slate-500">
                    {relativeTime(batch.createdAt)}
                  </p>
                </div>
                <span className="text-secondary">
                  <Glyph name="check" className="h-4 w-4" />
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

function ManualTab({ categories }) {
  const router = useRouter();
  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(today);
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState("debit");
  const [categoryId, setCategoryId] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          description,
          amount: Number(amount),
          type,
          categoryId: categoryId || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save");
      setDescription("");
      setAmount("");
      setMessage("Transaction added.");
      notifyDataChanged();
      router.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <label className="block text-sm">
        <span className="text-slate-600">Date</span>
        <input
          type="date"
          required
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="mt-1 w-full rounded-md border border-border px-3 py-2"
        />
      </label>
      <label className="block text-sm">
        <span className="text-slate-600">Description</span>
        <input
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="e.g. Checkers Hyde Park"
          className="mt-1 w-full rounded-md border border-border px-3 py-2"
        />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm">
          <span className="text-slate-600">Amount (R)</span>
          <input
            required
            type="number"
            min="0.01"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            className="mt-1 w-full rounded-md border border-border px-3 py-2"
          />
        </label>
        <label className="block text-sm">
          <span className="text-slate-600">Type</span>
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="mt-1 w-full rounded-md border border-border px-3 py-2"
          >
            <option value="debit">Payment (out)</option>
            <option value="credit">Deposit (in)</option>
          </select>
        </label>
      </div>
      <label className="block text-sm">
        <span className="text-slate-600">Category (optional)</span>
        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className="mt-1 w-full rounded-md border border-border px-3 py-2"
        >
          <option value="">Leave uncategorized</option>
          {categories
            .filter((c) => c.name !== "Uncategorized")
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
        </select>
      </label>
      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
      >
        {busy ? "Saving…" : "Add transaction"}
      </button>
      {message && <p className="text-sm text-secondary">{message}</p>}
      {error && <p className="text-sm text-tertiary">{error}</p>}
    </form>
  );
}
