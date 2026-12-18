"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { Stepper } from "@/components/Stepper";
import { ingestDocuments, type RawDocumentInput } from "@/lib/pipeline/ingest";
import { evaluateGateStatus } from "@/lib/pipeline/gate";
import { formatMinutes } from "@/lib/pipeline/timeSaved";
import { getInMemoryApiKey } from "@/lib/storage/localStore";
import { computeTimeSaved } from "@/lib/pipeline/timeSaved";
import type { ProviderId } from "@/lib/types";
import {
  AlertTriangle,
  ArrowRight,
  FileUp,
  Play,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
} from "lucide-react";

export default function WorkspacePage() {
  const router = useRouter();
  const {
    workspace,
    setWorkspace,
    loadDemo,
    setProviderAndModel,
    setManualBaselineMinutes,
  } = useWorkspace();

  const [pastedText, setPastedText] = useState("");
  const [pastedName, setPastedName] = useState("pasted-interviews.txt");
  const [pendingDocs, setPendingDocs] = useState<RawDocumentInput[]>([]);
  const [assumptionsText, setAssumptionsText] = useState<string[]>(
    workspace.assumptions_input.length > 0
      ? workspace.assumptions_input
      : ["Small solar installation companies primarily need automated customer follow-ups."]
  );
  const [isRunning, setIsRunning] = useState(false);
  const [providerError, setProviderError] = useState<{
    message: string;
    hint: string;
  } | null>(null);

  const gate = evaluateGateStatus(
    workspace.clusters,
    workspace.assumptions,
    workspace.decisions
  );

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const loaded: RawDocumentInput[] = [];
    for (const file of Array.from(files)) {
      const lower = file.name.toLowerCase();
      if (
        !lower.endsWith(".txt") &&
        !lower.endsWith(".csv") &&
        !lower.endsWith(".md") &&
        !lower.endsWith(".json")
      ) {
        setProviderError({
          message: `Unsupported file type: "${file.name}".`,
          hint: "Please upload .txt, .csv, .md, or .json files, or paste interview text directly below.",
        });
        continue;
      }
      const text = await file.text();
      loaded.push({ name: file.name, content: text });
    }
    if (loaded.length > 0) {
      setPendingDocs((prev) => [...prev, ...loaded]);
      setProviderError(null);
    }
    e.target.value = "";
  };

  const addAssumptionField = () => {
    if (assumptionsText.length < 3) {
      setAssumptionsText((prev) => [...prev, ""]);
    }
  };

  const updateAssumption = (idx: number, val: string) => {
    setAssumptionsText((prev) => prev.map((a, i) => (i === idx ? val : a)));
  };

  const removeAssumption = (idx: number) => {
    setAssumptionsText((prev) => prev.filter((_, i) => i !== idx));
  };

  const runPipeline = async () => {
    setProviderError(null);
    const docsToIngest: RawDocumentInput[] = [...pendingDocs];
    if (pastedText.trim()) {
      docsToIngest.push({
        name: pastedName.trim() || "pasted-notes.txt",
        content: pastedText,
        format: "paste",
      });
    }

    if (docsToIngest.length === 0) {
      setProviderError({
        message: "No customer research documents provided.",
        hint: "Upload a .txt/.csv/.json file, paste interview quotes, or click 'Load Synthetic Demo'.",
      });
      return;
    }

    const cleanAssumptions = assumptionsText
      .map((a) => a.trim())
      .filter(Boolean)
      .slice(0, 3);

    // Stage 1 & 2: Deterministic ingest & extract
    setIsRunning(true);
    setWorkspace((prev) => ({
      ...prev,
      error_message: null,
      stages: {
        ingest: "running",
        extract: "idle",
        cluster: "idle",
        challenge: "idle",
        human_gate: "blocked",
        experiment: "blocked",
        brief: "blocked",
      },
    }));

    const ingest = ingestDocuments(docsToIngest);
    if (ingest.evidence.length === 0) {
      setIsRunning(false);
      setWorkspace((prev) => ({
        ...prev,
        sources: ingest.sources,
        evidence: [],
        duplicates_removed: ingest.duplicates_removed,
        ingest_warnings: ingest.warnings,
        stages: {
          ...prev.stages,
          ingest: "completed",
          extract: "error",
        },
      }));
      setProviderError({
        message: "No customer statements could be extracted from your documents.",
        hint: "Ensure each statement is at least 12 characters long (one per line or CSV row).",
      });
      return;
    }

    setWorkspace((prev) => ({
      ...prev,
      is_demo: false,
      assumptions_input: cleanAssumptions,
      sources: ingest.sources,
      evidence: ingest.evidence,
      duplicates_removed: ingest.duplicates_removed,
      ingest_warnings: ingest.warnings,
      clusters: [],
      assumptions: [],
      decisions: {},
      experiment: null,
      final_decision: null,
      stages: {
        ingest: "completed",
        extract: "completed",
        cluster: "running",
        challenge: "running",
        human_gate: "blocked",
        experiment: "blocked",
        brief: "blocked",
      },
    }));

    try {
      const apiKey = getInMemoryApiKey(workspace.provider);
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: workspace.provider,
          model: workspace.model,
          apiKey,
          evidence: ingest.evidence,
          sources: ingest.sources,
          assumptions: cleanAssumptions,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setProviderError({
          message: data.error || "Analysis failed.",
          hint:
            data.hint ||
            "Retry, switch free providers in Settings, or switch to Cached Demo.",
        });
        setWorkspace((prev) => ({
          ...prev,
          error_message: data.error || "Analysis failed",
          stages: {
            ...prev.stages,
            cluster: "error",
            challenge: "error",
          },
        }));
        setIsRunning(false);
        return;
      }

      setWorkspace((prev) => ({
        ...prev,
        clusters: data.clusters,
        assumptions: data.assumptions,
        rejected_by_verifier: data.rejected_by_verifier ?? 0,
        model: data.model || prev.model,
        token_usage: data.usage ?? prev.token_usage,
        time_metrics: computeTimeSaved({
          manualBaselineMinutes: prev.time_metrics.manual_baseline_minutes,
          aiProcessingMs: data.ai_duration_ms ?? 0,
          humanReviewMs: 0,
        }),
        stages: {
          ingest: "completed",
          extract: "completed",
          cluster: "completed",
          challenge: "completed",
          human_gate: "running",
          experiment: "blocked",
          brief: "blocked",
        },
      }));
      setIsRunning(false);
      router.push("/evidence");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Network error";
      setProviderError({
        message: msg,
        hint: "Check your connection, retry, or switch to Cached Demo.",
      });
      setIsRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-950">
            Research Workspace
          </h1>
          <p className="text-sm text-zinc-600">
            Ingest customer interviews, enter your assumptions, and run the
            verified analysis pipeline.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              loadDemo();
              setProviderError(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-900 hover:bg-zinc-50"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Load Synthetic Demo</span>
          </button>
        </div>
      </div>

      <Stepper stages={workspace.stages} />

      {/* Real-state dashboard metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-lg border border-zinc-200 bg-white p-3">
          <p className="text-[11px] font-medium text-zinc-500">Documents</p>
          <p className="mt-1 text-lg font-semibold text-zinc-900">
            {workspace.sources.length}
          </p>
        </div>
        <div className="rounded-lg border border-zinc-200 bg-white p-3">
          <p className="text-[11px] font-medium text-zinc-500">Statements</p>
          <p className="mt-1 text-lg font-semibold text-zinc-900">
            {workspace.evidence.length}
          </p>
        </div>
        <div className="rounded-lg border border-zinc-200 bg-white p-3">
          <p className="text-[11px] font-medium text-zinc-500">
            Problem Clusters
          </p>
          <p className="mt-1 text-lg font-semibold text-zinc-900">
            {workspace.clusters.length}
          </p>
        </div>
        <div className="rounded-lg border border-zinc-200 bg-white p-3">
          <p className="text-[11px] font-medium text-zinc-500">
            Assumptions Checked
          </p>
          <p className="mt-1 text-lg font-semibold text-zinc-900">
            {workspace.assumptions.length}
          </p>
        </div>
        <div className="rounded-lg border border-zinc-200 bg-white p-3">
          <p className="text-[11px] font-medium text-zinc-500">
            Gate Pending
          </p>
          <p className="mt-1 text-lg font-semibold text-amber-700">
            {gate.pendingCount}
          </p>
        </div>
        <div className="rounded-lg border border-zinc-200 bg-white p-3">
          <p className="text-[11px] font-medium text-zinc-500">
            Est. Time Saved
          </p>
          <p className="mt-1 text-lg font-semibold text-emerald-700">
            {workspace.clusters.length > 0
              ? formatMinutes(workspace.time_metrics.time_saved_minutes)
              : "0m"}
          </p>
        </div>
      </div>

      {providerError && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
            <div className="flex-1">
              <p className="text-sm font-medium text-red-900">
                {providerError.message}
              </p>
              <p className="mt-1 text-xs text-red-800">{providerError.hint}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={runPipeline}
                  className="inline-flex items-center gap-1.5 rounded border border-red-300 bg-white px-2.5 py-1 text-xs font-medium text-red-900 hover:bg-red-100"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>Retry</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    loadDemo();
                    setProviderError(null);
                    router.push("/evidence");
                  }}
                  className="inline-flex items-center gap-1.5 rounded bg-zinc-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-zinc-800"
                >
                  <Sparkles className="h-3 w-3" />
                  <span>Switch to Cached Demo</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Left: Document Input */}
        <div className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900">
              1. Customer Research Sources
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              Upload TXT, CSV, MD, or JSON interview files, or paste raw notes
              below.
            </p>
          </div>

          <label className="flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-zinc-300 bg-zinc-50 px-4 py-5 text-center hover:bg-zinc-100">
            <FileUp className="mb-1.5 h-5 w-5 text-zinc-500" />
            <span className="text-xs font-medium text-zinc-800">
              Click to upload interview files (.txt, .csv, .md, .json)
            </span>
            <input
              type="file"
              multiple
              accept=".txt,.csv,.md,.json"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>

          {pendingDocs.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-zinc-700">
                Queued files ({pendingDocs.length}):
              </p>
              {pendingDocs.map((doc, idx) => (
                <div
                  key={`${doc.name}-${idx}`}
                  className="flex items-center justify-between rounded border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs"
                >
                  <span className="truncate font-medium text-zinc-800">
                    {doc.name} ({doc.content.length.toLocaleString()} chars)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPendingDocs((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="text-zinc-400 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-zinc-700">
                Or paste interview notes
              </label>
              <input
                type="text"
                value={pastedName}
                onChange={(e) => setPastedName(e.target.value)}
                className="w-40 rounded border border-zinc-200 px-2 py-0.5 text-xs text-zinc-700"
                placeholder="Source name"
              />
            </div>
            <textarea
              rows={6}
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              placeholder={`Customer 1: We lose hours every week syncing site surveys with field crews.\nCustomer 2: Automated follow-ups aren't our issue—install rescheduling is.`}
              className="w-full rounded-md border border-zinc-200 p-2.5 text-xs text-zinc-800 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none"
            />
          </div>
        </div>

        {/* Right: Assumptions + Config */}
        <div className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-zinc-900">
                2. Founder Assumptions to Challenge (1–3)
              </h2>
              <p className="mt-0.5 text-xs text-zinc-500">
                The agent will look for contradicting evidence and confirmation
                bias.
              </p>
            </div>
            {assumptionsText.length < 3 && (
              <button
                type="button"
                onClick={addAssumptionField}
                className="inline-flex items-center gap-1 rounded border border-zinc-200 px-2 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
              >
                <Plus className="h-3 w-3" />
                <span>Add</span>
              </button>
            )}
          </div>

          <div className="space-y-2.5">
            {assumptionsText.map((val, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <span className="mt-2 text-[11px] font-semibold text-zinc-400">
                  #{idx + 1}
                </span>
                <textarea
                  rows={2}
                  value={val}
                  onChange={(e) => updateAssumption(idx, e.target.value)}
                  placeholder="e.g. Early-stage teams mainly struggle with..."
                  className="w-full rounded-md border border-zinc-200 p-2 text-xs text-zinc-800 focus:border-zinc-400 focus:outline-none"
                />
                {assumptionsText.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeAssumption(idx)}
                    className="mt-2 text-zinc-400 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="grid gap-3 border-t border-zinc-100 pt-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-zinc-700">
                Free AI Provider
              </label>
              <select
                value={workspace.provider}
                onChange={(e) =>
                  setProviderAndModel(e.target.value as ProviderId)
                }
                className="mt-1 w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-800"
              >
                <option value="gemini">Gemini Flash (Free Tier)</option>
                <option value="groq">Groq Llama 3.3 70B (Free Tier)</option>
                <option value="ollama">Ollama Local (qwen3:4b)</option>
                <option value="demo">Cached Demo (Zero Keys)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700">
                Manual Baseline (Your Estimate, mins)
              </label>
              <input
                type="number"
                min={15}
                max={2400}
                value={workspace.time_metrics.manual_baseline_minutes}
                onChange={(e) =>
                  setManualBaselineMinutes(Number(e.target.value) || 480)
                }
                className="mt-1 w-full rounded-md border border-zinc-200 px-2.5 py-1.5 text-xs text-zinc-800"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            {workspace.provider === "demo" ? (
              <button
                type="button"
                onClick={() => {
                  loadDemo();
                  router.push("/evidence");
                }}
                className="inline-flex items-center gap-2 rounded-md bg-zinc-900 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Run Cached Demo Analysis</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={isRunning}
                onClick={runPipeline}
                className="inline-flex items-center gap-2 rounded-md bg-zinc-900 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
              >
                <Play className="h-3.5 w-3.5" />
                <span>
                  {isRunning ? "Running Pipeline..." : "Run Verified Analysis"}
                </span>
              </button>
            )}

            {workspace.clusters.length > 0 && (
              <Link
                href="/evidence"
                className="inline-flex items-center gap-1 text-xs font-medium text-zinc-700 hover:text-zinc-950"
              >
                <span>View Current Results</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
