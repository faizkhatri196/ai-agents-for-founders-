"use client";

import Link from "next/link";
import { useState } from "react";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { Stepper } from "@/components/Stepper";
import { EvidenceBadge } from "@/components/EvidenceBadge";
import { ArrowRight, AlertCircle, ChevronDown, ChevronUp, ShieldAlert } from "lucide-react";

export default function EvidencePage() {
  const { workspace, loadDemo } = useWorkspace();
  const [showLedger, setShowLedger] = useState(false);

  if (workspace.clusters.length === 0 && workspace.assumptions.length === 0) {
    return (
      <div className="space-y-6">
        <Stepper stages={workspace.stages} />
        <div className="rounded-lg border border-zinc-200 bg-white p-8 text-center">
          <p className="text-sm font-medium text-zinc-900">
            No analyzed evidence yet.
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Run an analysis in Workspace or load the synthetic solar demo to
            inspect verified quotes and assumption challenges.
          </p>
          <div className="mt-4 flex justify-center gap-3">
            <Link
              href="/workspace"
              className="rounded-md bg-zinc-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-zinc-800"
            >
              Go to Workspace
            </Link>
            <button
              type="button"
              onClick={loadDemo}
              className="rounded-md border border-zinc-300 bg-white px-3.5 py-2 text-xs font-medium text-zinc-800 hover:bg-zinc-50"
            >
              Load Synthetic Demo
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-950">
            Evidence &amp; Assumption Challenger
          </h1>
          <p className="text-sm text-zinc-600">
            Every quote below is deterministically verified against your
            ingested sources.
          </p>
        </div>

        <Link
          href="/gate"
          className="inline-flex items-center gap-2 rounded-md bg-zinc-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-zinc-800"
        >
          <span>Proceed to Human Gate</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <Stepper stages={workspace.stages} />

      {/* Verifier & Dedupe summary bar */}
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-zinc-200 bg-white px-4 py-2.5 text-xs">
        <span className="font-medium text-zinc-800">
          Sources: {workspace.sources.length}
        </span>
        <span className="text-zinc-300">|</span>
        <span className="font-medium text-zinc-800">
          Unique Statements: {workspace.evidence.length}
        </span>
        <span className="text-zinc-300">|</span>
        <span className="text-zinc-600">
          Exact Duplicates Removed: {workspace.duplicates_removed}
        </span>
        <span className="text-zinc-300">|</span>
        <span
          className={`rounded px-2 py-0.5 font-medium ${
            workspace.rejected_by_verifier > 0
              ? "bg-red-50 text-red-800"
              : "bg-emerald-50 text-emerald-800"
          }`}
        >
          Rejected by verifier: {workspace.rejected_by_verifier}
        </span>
      </div>

      {/* Assumption Challenger */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-500">
          Assumption Challenger
        </h2>

        {workspace.assumptions.length === 0 ? (
          <div className="rounded-lg border border-zinc-200 bg-white p-4 text-xs text-zinc-500">
            No founder assumptions were entered for this run.
          </div>
        ) : (
          <div className="space-y-4">
            {workspace.assumptions.map((asm) => (
              <div
                key={asm.assumption_id}
                className="rounded-lg border border-zinc-200 bg-white p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-zinc-500">
                        {asm.assumption_id}
                      </span>
                      <EvidenceBadge label={asm.epistemic_label} />
                      <span
                        className={`rounded px-2 py-0.5 text-xs font-semibold ${
                          asm.classification === "Supported"
                            ? "bg-emerald-50 text-emerald-800"
                            : asm.classification === "Contradicted"
                            ? "bg-red-50 text-red-800"
                            : asm.classification === "Partially supported"
                            ? "bg-amber-50 text-amber-800"
                            : "bg-zinc-100 text-zinc-700"
                        }`}
                      >
                        {asm.classification}
                      </span>
                      <span className="text-xs text-zinc-500">
                        Confidence: {asm.confidence}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-base font-semibold text-zinc-950">
                      &ldquo;{asm.assumption}&rdquo;
                    </h3>
                  </div>
                </div>

                <p className="text-sm leading-relaxed text-zinc-700">
                  {asm.explanation}
                </p>

                {/* Devil's Advocate Box */}
                <div className="rounded-md border border-red-200 bg-red-50/70 p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-red-900">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    <span>
                      Devil&apos;s Advocate (Strongest Case Against, Using Only
                      Evidence)
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-red-900">
                    {asm.devils_advocate}
                  </p>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  {/* Supporting */}
                  <div className="space-y-2 rounded-md border border-zinc-200 bg-zinc-50/70 p-3">
                    <p className="text-xs font-semibold text-zinc-800">
                      Supporting Quotes ({asm.supporting_quotes.length})
                    </p>
                    {asm.supporting_quotes.length === 0 ? (
                      <p className="text-xs text-zinc-500">
                        No verified supporting quotes.
                      </p>
                    ) : (
                      asm.supporting_quotes.map((q) => (
                        <div
                          key={q.evidence_id}
                          className="rounded border border-zinc-200 bg-white p-2.5 text-xs"
                        >
                          <div className="mb-1 flex flex-wrap items-center gap-1.5">
                            <EvidenceBadge label={q.epistemic_label} />
                            <span className="font-mono text-[11px] text-zinc-500">
                              {q.evidence_id} · {q.source_location}
                            </span>
                          </div>
                          <p className="text-zinc-800">&ldquo;{q.quote}&rdquo;</p>
                          <p className="mt-1 text-[11px] text-zinc-500">
                            — {q.speaker}
                          </p>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Contradicting */}
                  <div className="space-y-2 rounded-md border border-zinc-200 bg-zinc-50/70 p-3">
                    <p className="text-xs font-semibold text-zinc-800">
                      Contradicting Quotes ({asm.contradicting_quotes.length})
                    </p>
                    {asm.contradicting_quotes.length === 0 ? (
                      <p className="text-xs text-zinc-500">
                        No verified contradicting quotes.
                      </p>
                    ) : (
                      asm.contradicting_quotes.map((q) => (
                        <div
                          key={q.evidence_id}
                          className="rounded border border-zinc-200 bg-white p-2.5 text-xs"
                        >
                          <div className="mb-1 flex flex-wrap items-center gap-1.5">
                            <EvidenceBadge label={q.epistemic_label} />
                            <span className="font-mono text-[11px] text-zinc-500">
                              {q.evidence_id} · {q.source_location}
                            </span>
                          </div>
                          <p className="text-zinc-800">&ldquo;{q.quote}&rdquo;</p>
                          <p className="mt-1 text-[11px] text-zinc-500">
                            — {q.speaker}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="grid gap-3 border-t border-zinc-100 pt-3 text-xs sm:grid-cols-3">
                  <div>
                    <p className="font-semibold text-zinc-700">
                      Missing Evidence
                    </p>
                    <p className="mt-0.5 text-zinc-600">
                      {asm.missing_evidence}
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-zinc-700">
                      Confirmation Bias Risk
                    </p>
                    <p className="mt-0.5 text-zinc-600">
                      {asm.confirmation_bias_note}
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-zinc-700">
                      Neutral Validation Question
                    </p>
                    <p className="mt-0.5 text-zinc-800">
                      &ldquo;{asm.neutral_validation_question}&rdquo;
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Problem Clusters with Deterministic Scoring */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-500">
            Problem Clusters &amp; Deterministic Prioritization
          </h2>
          <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500">
            <AlertCircle className="h-3 w-3" />
            Exploratory prioritization aid, not validated market demand
          </span>
        </div>

        <div className="space-y-4">
          {workspace.clusters.map((cluster) => (
            <div
              key={cluster.cluster_id}
              className="rounded-lg border border-zinc-200 bg-white p-5 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono text-zinc-500">
                      {cluster.cluster_id}
                    </span>
                    <EvidenceBadge label={cluster.epistemic_label} />
                    <span className="rounded bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-700">
                      {cluster.category.replace("_", " ")}
                    </span>
                    <span className="text-xs text-zinc-500">
                      Confidence: {cluster.confidence}
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-base font-semibold text-zinc-950">
                    {cluster.title}
                  </h3>
                </div>

                <div className="rounded-md border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-right">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                    Exploratory Score
                  </p>
                  <p className="text-lg font-semibold text-zinc-950">
                    {cluster.scoring.total} / 100
                  </p>
                </div>
              </div>

              <p className="text-sm text-zinc-700">{cluster.summary}</p>

              {/* Component-by-component deterministic score */}
              <div className="grid grid-cols-2 gap-2 rounded-md border border-zinc-200 bg-zinc-50 p-3 text-xs sm:grid-cols-5">
                <div>
                  <span className="text-zinc-500">Frequency (0–25)</span>
                  <p className="font-semibold text-zinc-900">
                    {cluster.scoring.frequency}
                  </p>
                </div>
                <div>
                  <span className="text-zinc-500">Severity (0–25)</span>
                  <p className="font-semibold text-zinc-900">
                    {cluster.scoring.severity}
                  </p>
                </div>
                <div>
                  <span className="text-zinc-500">Urgency (0–20)</span>
                  <p className="font-semibold text-zinc-900">
                    {cluster.scoring.urgency}
                  </p>
                </div>
                <div>
                  <span className="text-zinc-500">Quality (0–20)</span>
                  <p className="font-semibold text-zinc-900">
                    {cluster.scoring.evidence_quality}
                  </p>
                </div>
                <div>
                  <span className="text-zinc-500">Contradiction (-15–0)</span>
                  <p className="font-semibold text-red-700">
                    {cluster.scoring.contradiction_penalty}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-zinc-700">
                  Verified Supporting Quotes ({cluster.supporting_quotes.length})
                </p>
                <div className="grid gap-2 md:grid-cols-2">
                  {cluster.supporting_quotes.map((q) => (
                    <div
                      key={q.evidence_id}
                      className="rounded border border-zinc-200 bg-zinc-50/50 p-2.5 text-xs"
                    >
                      <div className="mb-1 flex items-center gap-1.5">
                        <EvidenceBadge label={q.epistemic_label} />
                        <span className="font-mono text-[11px] text-zinc-500">
                          {q.evidence_id} · {q.source_location}
                        </span>
                      </div>
                      <p className="text-zinc-800">&ldquo;{q.quote}&rdquo;</p>
                      <p className="mt-1 text-[11px] text-zinc-500">
                        — {q.speaker}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {cluster.contradicting_quotes.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-red-800">
                    Contradicting Quotes ({cluster.contradicting_quotes.length})
                  </p>
                  <div className="grid gap-2 md:grid-cols-2">
                    {cluster.contradicting_quotes.map((q) => (
                      <div
                        key={q.evidence_id}
                        className="rounded border border-red-200 bg-red-50/40 p-2.5 text-xs"
                      >
                        <div className="mb-1 flex items-center gap-1.5">
                          <EvidenceBadge label={q.epistemic_label} />
                          <span className="font-mono text-[11px] text-zinc-500">
                            {q.evidence_id} · {q.source_location}
                          </span>
                        </div>
                        <p className="text-zinc-800">&ldquo;{q.quote}&rdquo;</p>
                        <p className="mt-1 text-[11px] text-zinc-500">
                          — {q.speaker}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <p className="text-xs text-zinc-500">
                <span className="font-medium text-zinc-700">Limitations:</span>{" "}
                {cluster.limitations}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Raw Evidence Ledger */}
      <section className="rounded-lg border border-zinc-200 bg-white">
        <button
          type="button"
          onClick={() => setShowLedger((s) => !s)}
          className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-semibold text-zinc-800 hover:bg-zinc-50"
        >
          <span>
            Full Verified Evidence Ledger ({workspace.evidence.length} statements)
          </span>
          {showLedger ? (
            <ChevronUp className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
        </button>

        {showLedger && (
          <div className="divide-y divide-zinc-100 border-t border-zinc-200">
            {workspace.evidence.map((ev) => (
              <div key={ev.evidence_id} className="px-4 py-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-2 text-zinc-500">
                  <span className="font-mono font-semibold text-zinc-800">
                    {ev.evidence_id}
                  </span>
                  <span>{ev.source_id}</span>
                  <span>·</span>
                  <span>{ev.source_name}</span>
                  <span>·</span>
                  <span>{ev.source_location}</span>
                  <span>·</span>
                  <span className="text-zinc-700">{ev.speaker}</span>
                </div>
                <p className="mt-1 text-zinc-800">&ldquo;{ev.quote}&rdquo;</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
