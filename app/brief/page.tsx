"use client";

import { useState } from "react";
import Link from "next/link";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { Stepper } from "@/components/Stepper";
import { evaluateGateStatus } from "@/lib/pipeline/gate";
import { formatMinutes } from "@/lib/pipeline/timeSaved";
import { Download, Lock, Printer, CheckCircle2 } from "lucide-react";

export default function BriefPage() {
  const { workspace, setFinalDecision } = useWorkspace();
  const [verdict, setVerdict] = useState<"GO" | "PIVOT" | "KILL">(
    workspace.final_decision?.verdict ?? "PIVOT"
  );
  const [reasoning, setReasoning] = useState(
    workspace.final_decision?.reasoning ?? ""
  );
  const [decisionError, setDecisionError] = useState<string | null>(null);

  const gate = evaluateGateStatus(
    workspace.clusters,
    workspace.assumptions,
    workspace.decisions
  );

  const handleSaveFinalDecision = (e: React.FormEvent) => {
    e.preventDefault();
    if (reasoning.trim().length < 20) {
      setDecisionError(
        "Please write at least 20 characters explaining your founder decision."
      );
      return;
    }
    setDecisionError(null);
    setFinalDecision({
      verdict,
      reasoning: reasoning.trim(),
      decided_at: new Date().toISOString(),
    });
  };

  const exportMarkdown = () => {
    const lines: string[] = [
      `# FounderMind Decision Brief (${workspace.run_id})`,
      ``,
      `- Generated: ${new Date().toISOString()}`,
      `- Provider: ${workspace.provider} (${workspace.model})`,
      `- Data mode: ${workspace.is_demo ? "SYNTHETIC DEMO" : "User Research"}`,
      `- Verified statements: ${workspace.evidence.length} (Duplicates removed: ${workspace.duplicates_removed}, Rejected by verifier: ${workspace.rejected_by_verifier})`,
      ``,
      `## 1. Founder Final Decision`,
      workspace.final_decision
        ? `- **Verdict**: ${workspace.final_decision.verdict}\n- **Reasoning**: ${workspace.final_decision.reasoning}\n- **Decided at**: ${workspace.final_decision.decided_at}`
        : `- Pending founder decision`,
      ``,
      `## 2. Human Gate Log`,
      ...Object.values(workspace.decisions).map(
        (d) =>
          `- **${d.target_id}** (${d.decision}): ${
            d.decision === "EDIT" && d.edited_text
              ? d.edited_text
              : d.original_ai_finding
          }${d.note ? ` — _Note: ${d.note}_` : ""}`
      ),
      ``,
      `## 3. Validation Experiment`,
      workspace.experiment
        ? [
            `- **Objective**: ${workspace.experiment.research_objective}`,
            `- **Target Customer**: ${workspace.experiment.target_customer_profile}`,
            `- **Suggested Experiment**: ${workspace.experiment.suggested_experiment}`,
            `- **Next Review Date**: ${workspace.experiment.next_review_date}`,
            ``,
            `### Neutral Interview Questions`,
            ...workspace.experiment.interview_questions.map(
              (q, i) => `${i + 1}. ${q}`
            ),
            ``,
            `### Success Indicators`,
            ...workspace.experiment.success_indicators.map((s) => `- ${s}`),
            ``,
            `### Failure Indicators`,
            ...workspace.experiment.failure_indicators.map((s) => `- ${s}`),
          ].join("\n")
        : `- No experiment generated yet.`,
      ``,
      `## 4. Time-Saved Report`,
      `- Manual Baseline (ESTIMATED): ${formatMinutes(workspace.time_metrics.manual_baseline_minutes)}`,
      `- AI Processing (MEASURED): ${(workspace.time_metrics.ai_processing_ms / 1000).toFixed(1)}s`,
      `- Human Review (MEASURED): ${(workspace.time_metrics.human_review_ms / 1000).toFixed(1)}s`,
      `- Time Saved: ${formatMinutes(workspace.time_metrics.time_saved_minutes)} (${workspace.time_metrics.reduction_percent}% reduction)`,
    ];

    const blob = new Blob([lines.join("\n")], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `foundermind-brief-${workspace.run_id}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!gate.isUnlocked) {
    return (
      <div className="space-y-6">
        <Stepper stages={workspace.stages} />
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 text-center">
          <Lock className="mx-auto mb-2 h-5 w-5 text-amber-700" />
          <p className="text-sm font-semibold text-amber-950">
            Decision Brief Locked
          </p>
          <p className="mt-1 text-xs text-amber-800">
            Complete the Human Judgment Gate first ({gate.pendingCount}{" "}
            decision(s) pending). FounderMind never generates a final brief
            without explicit human review.
          </p>
          <Link
            href="/gate"
            className="mt-4 inline-block rounded-md bg-zinc-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-zinc-800"
          >
            Go to Human Gate
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-950">
            Decision Brief, Experiment &amp; Time-Saved Report
          </h1>
          <p className="text-sm text-zinc-600">
            Export your evidence-backed brief or record your final Go / Pivot /
            Kill decision.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={exportMarkdown}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Markdown</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print / Save PDF</span>
          </button>
        </div>
      </div>

      <div className="no-print">
        <Stepper stages={workspace.stages} />
      </div>

      {/* Time-Saved Report */}
      <section className="print-break-inside-avoid rounded-lg border border-zinc-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-zinc-950">
            Time-Saved Measurement
          </h2>
          <span className="text-[11px] text-zinc-500">
            Clearly distinguishes ESTIMATED baseline from MEASURED timers
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div className="rounded border border-zinc-200 bg-zinc-50 p-3">
            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
              ESTIMATED
            </span>
            <p className="mt-1.5 text-[11px] text-zinc-500">Manual Baseline</p>
            <p className="text-base font-semibold text-zinc-900">
              {formatMinutes(workspace.time_metrics.manual_baseline_minutes)}
            </p>
          </div>

          <div className="rounded border border-zinc-200 bg-zinc-50 p-3">
            <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-900">
              MEASURED
            </span>
            <p className="mt-1.5 text-[11px] text-zinc-500">AI Processing</p>
            <p className="text-base font-semibold text-zinc-900">
              {(workspace.time_metrics.ai_processing_ms / 1000).toFixed(1)}s
            </p>
          </div>

          <div className="rounded border border-zinc-200 bg-zinc-50 p-3">
            <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-900">
              MEASURED
            </span>
            <p className="mt-1.5 text-[11px] text-zinc-500">Human Review</p>
            <p className="text-base font-semibold text-zinc-900">
              {(workspace.time_metrics.human_review_ms / 1000).toFixed(1)}s
            </p>
          </div>

          <div className="rounded border border-zinc-200 bg-zinc-50 p-3">
            <span className="rounded bg-zinc-200 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-800">
              DERIVED
            </span>
            <p className="mt-1.5 text-[11px] text-zinc-500">Time Saved</p>
            <p className="text-base font-semibold text-emerald-700">
              {formatMinutes(workspace.time_metrics.time_saved_minutes)}
            </p>
          </div>

          <div className="rounded border border-zinc-200 bg-zinc-50 p-3">
            <span className="rounded bg-zinc-200 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-800">
              DERIVED
            </span>
            <p className="mt-1.5 text-[11px] text-zinc-500">Reduction</p>
            <p className="text-base font-semibold text-emerald-700">
              {workspace.time_metrics.reduction_percent}%
            </p>
          </div>
        </div>
      </section>

      {/* Experiment Plan */}
      <section className="print-break-inside-avoid rounded-lg border border-zinc-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-zinc-950">
            Validation Experiment (Generated from Approved Findings Only)
          </h2>
          {workspace.experiment && (
            <span className="text-xs text-zinc-500">
              Next review: {workspace.experiment.next_review_date}
            </span>
          )}
        </div>

        {!workspace.experiment ? (
          <div className="rounded border border-zinc-200 bg-zinc-50 p-4 text-xs text-zinc-600">
            No experiment generated yet. Return to{" "}
            <Link href="/gate" className="font-medium text-zinc-900 underline">
              Human Gate
            </Link>{" "}
            to generate an experiment from your accepted/edited findings.
          </div>
        ) : (
          <div className="space-y-4 text-xs">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="font-semibold text-zinc-700">
                  Research Objective
                </p>
                <p className="mt-1 text-zinc-800">
                  {workspace.experiment.research_objective}
                </p>
              </div>
              <div>
                <p className="font-semibold text-zinc-700">
                  Target Customer Profile
                </p>
                <p className="mt-1 text-zinc-800">
                  {workspace.experiment.target_customer_profile}
                </p>
              </div>
            </div>

            <div>
              <p className="font-semibold text-zinc-700">
                Suggested Experiment
              </p>
              <p className="mt-1 text-zinc-800">
                {workspace.experiment.suggested_experiment}
              </p>
            </div>

            <div>
              <p className="font-semibold text-zinc-700">
                7 Neutral, Non-Leading Interview Questions
              </p>
              <ol className="mt-1.5 list-decimal space-y-1.5 pl-4 text-zinc-800">
                {workspace.experiment.interview_questions.map((q, idx) => (
                  <li key={idx}>{q}</li>
                ))}
              </ol>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded border border-emerald-200 bg-emerald-50/50 p-3">
                <p className="font-semibold text-emerald-900">
                  Success Indicators
                </p>
                <ul className="mt-1 list-disc space-y-1 pl-4 text-emerald-900">
                  {workspace.experiment.success_indicators.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded border border-red-200 bg-red-50/50 p-3">
                <p className="font-semibold text-red-900">
                  Failure Indicators
                </p>
                <ul className="mt-1 list-disc space-y-1 pl-4 text-red-900">
                  {workspace.experiment.failure_indicators.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div>
              <p className="font-semibold text-zinc-700">Evidence Needed</p>
              <p className="mt-1 text-zinc-800">
                {workspace.experiment.evidence_needed}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Final Founder Decision (Agent NEVER decides) */}
      <section className="print-break-inside-avoid rounded-lg border border-zinc-900 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-zinc-950">
              Final Founder Decision (You Decide — Never the AI)
            </h2>
            <p className="text-xs text-zinc-500">
              Record your Go / Pivot / Kill call with reasoning (minimum 20
              characters).
            </p>
          </div>
          {workspace.final_decision && (
            <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Recorded: {workspace.final_decision.verdict}</span>
            </span>
          )}
        </div>

        <form onSubmit={handleSaveFinalDecision} className="space-y-3">
          <div className="flex gap-2">
            {(["GO", "PIVOT", "KILL"] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setVerdict(v)}
                className={`rounded-md border px-4 py-1.5 text-xs font-semibold ${
                  verdict === v
                    ? "border-zinc-900 bg-zinc-900 text-white"
                    : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
                }`}
              >
                {v}
              </button>
            ))}
          </div>

          <textarea
            rows={3}
            value={reasoning}
            onChange={(e) => setReasoning(e.target.value)}
            placeholder="Write your decision reasoning based on the verified evidence (e.g., Pivoting from sales follow-up bot to field crew handoff & inspection checklist tool because...)"
            className="w-full rounded-md border border-zinc-300 p-2.5 text-xs text-zinc-900"
          />

          {decisionError && (
            <p className="text-xs text-red-700">{decisionError}</p>
          )}

          <button
            type="submit"
            className="no-print rounded-md bg-zinc-900 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800"
          >
            Save Founder Decision
          </button>
        </form>
      </section>
    </div>
  );
}
