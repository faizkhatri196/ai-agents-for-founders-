"use client";

import { useEffect, useState } from "react";
import { useWorkspace } from "@/components/WorkspaceProvider";
import {
  clearInMemoryApiKeys,
  getInMemoryApiKey,
  setInMemoryApiKey,
} from "@/lib/storage/localStore";
import type { ProviderId } from "@/lib/types";
import { CheckCircle2, KeyRound, RefreshCw, Trash2, XCircle } from "lucide-react";

interface HealthData {
  defaultProvider: string;
  providers: Record<
    ProviderId,
    { configured: boolean; model: string; baseUrl?: string; freeTier: boolean }
  >;
}

export default function SettingsPage() {
  const { workspace, setProviderAndModel, deleteAllData } = useWorkspace();
  const [health, setHealth] = useState<HealthData | null>(null);
  const [geminiKey, setGeminiKey] = useState(
    () => getInMemoryApiKey("gemini") || ""
  );
  const [groqKey, setGroqKey] = useState(() => getInMemoryApiKey("groq") || "");
  const [modelOverride, setModelOverride] = useState(workspace.model);
  const [deletedBanner, setDeletedBanner] = useState(false);

  const fetchHealth = async () => {
    try {
      const res = await fetch("/api/health");
      if (res.ok) {
        setHealth(await res.json());
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchHealth();
  }, []);

  const handleSaveKeys = () => {
    setInMemoryApiKey("gemini", geminiKey);
    setInMemoryApiKey("groq", groqKey);
    setProviderAndModel(workspace.provider, modelOverride);
  };

  const handleDeleteAll = () => {
    deleteAllData();
    setGeminiKey("");
    setGroqKey("");
    clearInMemoryApiKeys();
    setDeletedBanner(true);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-zinc-950">
          Model &amp; Privacy Settings
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Equal Access Policy: FounderMind runs strictly on free-tier models,
          local Ollama, or the zero-key Cached Demo.
        </p>
      </div>

      {/* Active Provider */}
      <div className="rounded-lg border border-zinc-200 bg-white p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-zinc-900">
            Active Provider &amp; Model
          </h2>
          <button
            type="button"
            onClick={fetchHealth}
            className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 hover:text-zinc-900"
          >
            <RefreshCw className="h-3 w-3" />
            <span>Refresh Status</span>
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {(["gemini", "groq", "ollama", "demo"] as ProviderId[]).map((pid) => {
            const info = health?.providers?.[pid];
            const active = workspace.provider === pid;
            return (
              <button
                key={pid}
                type="button"
                onClick={() => {
                  setProviderAndModel(pid);
                  if (info?.model) setModelOverride(info.model);
                }}
                className={`flex items-start justify-between rounded-md border p-3 text-left transition-colors ${
                  active
                    ? "border-zinc-900 bg-zinc-50"
                    : "border-zinc-200 bg-white hover:bg-zinc-50"
                }`}
              >
                <div>
                  <p className="text-xs font-semibold uppercase text-zinc-900">
                    {pid}
                  </p>
                  <p className="mt-0.5 text-[11px] text-zinc-500">
                    {info?.model || "Default free model"}
                  </p>
                </div>
                {info?.configured ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                ) : (
                  <XCircle className="h-4 w-4 text-zinc-300" />
                )}
              </button>
            );
          })}
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-700">
            Model Name
          </label>
          <input
            type="text"
            value={modelOverride}
            onChange={(e) => setModelOverride(e.target.value)}
            onBlur={() => setProviderAndModel(workspace.provider, modelOverride)}
            className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-1.5 text-xs text-zinc-800"
          />
          <p className="mt-1 text-[11px] text-zinc-500">
            Ollama local default: <code>qwen3:4b</code> (run{" "}
            <code>ollama serve</code> and <code>ollama pull qwen3:4b</code>).
          </p>
        </div>
      </div>

      {/* Bring Your Own Free Key (In-memory only) */}
      <div className="rounded-lg border border-zinc-200 bg-white p-5 space-y-4">
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-zinc-700" />
          <h2 className="text-sm font-semibold text-zinc-900">
            Bring Your Own Free Key (In-Memory Only)
          </h2>
        </div>
        <p className="text-xs text-zinc-600">
          Keys entered here are stored in browser memory only for this session
          and are never written to localStorage or disk.
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-zinc-700">
              Gemini Free-Tier Key
            </label>
            <input
              type="password"
              value={geminiKey}
              onChange={(e) => setGeminiKey(e.target.value)}
              placeholder="Optional session key"
              className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700">
              Groq Free-Tier Key
            </label>
            <input
              type="password"
              value={groqKey}
              onChange={(e) => setGroqKey(e.target.value)}
              placeholder="Optional session key"
              className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-1.5 text-xs"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={handleSaveKeys}
          className="rounded-md bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"
        >
          Apply Session Keys
        </button>
      </div>

      {/* Delete All Data */}
      <div className="rounded-lg border border-red-200 bg-white p-5 space-y-3">
        <h2 className="text-sm font-semibold text-red-900">
          Data Minimization &amp; Reset
        </h2>
        <p className="text-xs text-zinc-600">
          Remove all ingested documents, evidence, decisions, and session keys
          from this browser.
        </p>
        <button
          type="button"
          onClick={handleDeleteAll}
          className="inline-flex items-center gap-1.5 rounded-md border border-red-300 bg-red-50 px-3.5 py-1.5 text-xs font-medium text-red-800 hover:bg-red-100"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>Delete all data</span>
        </button>
        {deletedBanner && (
          <p className="text-xs font-medium text-emerald-700">
            All local workspace data and in-memory keys have been deleted.
          </p>
        )}
      </div>
    </div>
  );
}
