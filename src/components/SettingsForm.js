"use client";

import { useState } from "react";

export default function SettingsForm({ initialMode, hasApiKey }) {
  const [mode, setMode] = useState(initialMode || "hybrid");
  const [apiKey, setApiKey] = useState("");
  const [clearKey, setClearKey] = useState(false);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSave(event) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const body = { classificationMode: mode };
      if (clearKey) body.openaiApiKey = "";
      else if (apiKey.trim()) body.openaiApiKey = apiKey.trim();

      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      setMessage("Settings saved.");
      setApiKey("");
      setClearKey(false);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="ft-card max-w-xl space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-primary">Settings</h1>
        <p className="mt-2 text-slate-500">
          Classification mode controls what happens to rows you leave as &quot;Auto&quot; on import.
        </p>
      </div>

      <fieldset className="space-y-3">
        <legend className="text-sm font-medium text-primary">Classification mode</legend>
        {[
          {
            value: "hybrid",
            label: "Hybrid",
            help: "Rules first, then AI for leftovers (needs API key).",
          },
          {
            value: "rules",
            label: "Rules only",
            help: "Only your rules. Unmatched → Uncategorized.",
          },
          {
            value: "manual",
            label: "Manual",
            help: "No auto-assign. Everything starts Uncategorized.",
          },
        ].map((option) => (
          <label
            key={option.value}
            className={`flex cursor-pointer gap-3 rounded-lg border p-3 ${
              mode === option.value
                ? "border-secondary bg-emerald-50"
                : "border-border bg-white"
            }`}
          >
            <input
              type="radio"
              name="mode"
              value={option.value}
              checked={mode === option.value}
              onChange={() => setMode(option.value)}
              className="mt-1"
            />
            <span>
              <span className="block font-medium text-primary">{option.label}</span>
              <span className="text-sm text-slate-500">{option.help}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <div className="space-y-2">
        <label className="block text-sm font-medium text-primary">
          OpenAI API key (optional, for hybrid AI)
        </label>
        <p className="text-sm text-slate-500">
          Stored locally in your SQLite database.{" "}
          {hasApiKey ? "A key is currently saved." : "No key saved yet."}
        </p>
        <input
          type="password"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder={hasApiKey ? "Enter new key to replace" : "sk-..."}
          className="w-full rounded-md border border-border px-3 py-2 text-sm"
        />
        {hasApiKey && (
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={clearKey}
              onChange={(e) => setClearKey(e.target.checked)}
            />
            Clear saved API key
          </label>
        )}
      </div>

      <button
        type="submit"
        disabled={saving}
        className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
      >
        {saving ? "Saving…" : "Save settings"}
      </button>

      {message && <p className="text-sm text-slate-500">{message}</p>}
    </form>
  );
}
