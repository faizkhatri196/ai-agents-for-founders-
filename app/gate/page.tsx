"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { Stepper } from "@/components/Stepper";
import { EvidenceBadge } from "@/components/EvidenceBadge";
import {
  evaluateGateStatus,
  getApprovedFindingsForExperiment,
} from "@/lib/pipeline/gate";
import { getInMemoryApiKey } from "@/lib/storage/localStore";
import type { ExperimentPlan, HumanDecisionType } from "@/lib/types";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Edit3,
  FlaskConical,
  HelpCircle,
  Lock,
  Search,
  X,
} from "lucide-react";

const DECISION_BUTTONS: Array<{
  type: HumanDecisionType;
  label: string;
  icon: typeof Check;
  activeClass: string;
}> = [
  {
    type: "ACCEPT",
    label: "Accept",
    icon: Check,
    activeClass: "border-emerald-600 bg-emerald-600 text-white",
  },
  {
    type: "EDIT",
    label: "Edit",
    icon: Edit3,
    activeClass: "border-zinc-900 bg-zinc-900 text-white",
  },
  {
    type: "REJECT",
    label: "Reject",
    icon: X,
    activeClass: "border-red-600 bg-red-600 text-white",
  },
  {
    type: "INSUFFICIENT_EVIDENCE",
    label: "Insufficient Evidence",
    icon: HelpCircle,
    activeClass: "border-amber-600 bg-amber-600 text-white",
  },
  {
    type: "REQUEST_MORE_RESEARCH",
    label: "Request More Research",
    icon: Search,
    activeClass: "border-indigo-600 bg-indigo-600 text-white",
  },
];

export default function HumanGatePage() {
  const router = useRouter();
  const {
    workspace,
    recordHumanDecision,
    addReviewTimeMs,
    setExperimentPlan,
    loadDemo,
  } = useWorkspace();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  // Measure actual human review duration on this page
  const lastTickRef = useRef<number>(Date.now());
  useEffect(() => {
    lastTickRef.current = Date.now();
    const interval = setInterval(() => {
      const now = Date.now();
      const delta = now - lastTickRef.current;
      lastTickRef.current = now;
      if (delta > 0 && delta < 15_000) {
        addReviewTimeMs(delta);
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [addReviewTimeMs]);

  const gate = evaluateGateStatus(
    workspace.clusters,
    workspace.assumptions,
    workspace.decisions
  );

  const approvedFindings = getApprovedFindingsForExperiment(
    workspace.clusters,
    workspace.assumptions,
    workspace.decisions
  );

  if (workspace.clusters.length === 0 && workspace.assumptions.length === 0) {
    return (
      <div className="space-y-6">
        <Stepper stages={workspace.stages} />
        <div className="rounded-lg border border-zinc-200 bg-white p-8 text-center">
          <p className="text-sm font-medium text-zinc-900">
            No findings waiting for review.
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Run an analysis or load the synthetic demo first.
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

  const handleDecision = (
    targetId: string,
    targetType: "cluster" | "assumption",
    targetTitle: string,
    originalFinding: string,
    decision: HumanDecisionType
  ) => {
    if (decision === "EDIT") {
      setEditingId(targetId);
      setEditDraft(
        workspace.decisions[targetId]?.edited_text || originalFinding
      );
      return;
    }

    setEditingId(null);
    recordHumanDecision({
      target_id: targetId,
      target_type: targetType,
      target_title: targetTitle,
      original_ai_finding: originalFinding,
      decision,
      note: noteDrafts[targetId] ?? workspace.decisions[targetId]?.note ?? "",
      timestamp: new Date().toISOString(),
    });
  };

  const saveEdit = (
    targetId: string,
    targetType: "cluster" | "assumption",
    targetTitle: string,
    originalFinding: string
  ) => {
    recordHumanDecision({
      target_id: targetId,
      target_type: targetType,
      target_title: targetTitle,
      original_ai_finding: originalFinding,
      decision: "EDIT",
      edited_text: editDraft.trim() || originalFinding,
      note: noteDrafts[targetId] ?? workspace.decisions[targetId]?.note ?? "",
      timestamp: new Date().toISOString(),
    });
    setEditingId(null);
  };

  const handleGenerateExperiment = async () => {
    if (!gate.isUnlocked || approvedFindings.length === 0) return;
    setGenError(null);
    setGenerating(true);

    // If running in Cached Demo mode, build a deterministic demo experiment
    // strictly from the founder's approved findings so zero keys are needed.
    if (workspace.provider === "demo") {
      const start = Date.now();
      const nextReview = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10);

      const demoExperiment: ExperimentPlan = {
        experiment_id: "EXP-DEMO-001",
        research_objective:
          "Validate whether field crew coordination & site-to-crew handoff failures represent a paid software wedge for 8–30 person solar installers.",
        unvalidated_assumption:
          approvedFindings[0]?.text ||
          "Solar installers will pay for a dedicated field handoff & dispatch coordination workflow.",
        target_customer_profile:
          "Operations Leads and Project Managers at residential solar installation companies with 2–5 active install crews (8–30 employees).",
        suggested_experiment:
          "Run 8 structured 20-minute workflow-shadowing interviews where installers walk through their last 2 failed inspections or crew-idle incidents and show the exact WhatsApp/spreadsheet tools they used.",
        interview_questions: [
          "Walk me through the last time an install crew arrived on site and couldn't complete the job as planned—what happened?",
          "Where did the most recent site-survey revision or change order live before the crew drove out?",
          "How did your team handle the last municipal inspection failure or missing photo, from discovery to sign-off?",
          "Show me the exact messages or spreadsheets you checked yesterday morning to dispatch your crews.",
          "When a crew finishes early or gets rained out, how do you decide where they go next?",
          "What tools have you tried in the past 12 months to fix scheduling or customer updates, and why did you keep or drop them?",
          "What did the last crew delay or rework incident actually cost you in labor hours or delayed milestone billing?",
        ],
        expected_observations:
          "At least 5 of 8 operators show ad-hoc WhatsApp + spreadsheet workarounds for crew dispatch and inspection photos, and quantify weekly rework/idle losses.",
        success_indicators: [
          ">= 5/8 operators report at least 1 costly crew-handoff or inspection-rework incident in the past 14 days.",
          ">= 3/8 operators agree to a 2-week manual concierge pilot with real job packets.",
        ],
        failure_indicators: [
          "Operators say existing FSM tools (e.g. ServiceTitan/Jobber) already solve handoffs and they won't switch.",
          "Losses are minor (< 2 crew-hours/month) and no budget owner exists.",
        ],
        evidence_needed:
          "Screen-shared proof of current WhatsApp/spreadsheet workarounds plus concrete labor-hour or billing-delay cost from the last 30 days.",
        next_review_date: nextReview,
        based_on_finding_ids: approvedFindings.map((f) => f.id),
      };

      setExperimentPlan(demoExperiment, Date.now() - start, {
        calls: 0,
        prompt_tokens: 0,
        completion_tokens: 0,
        total_tokens: 0,
      });
      setGenerating(false);
      router.push("/brief");
      return;
    }

    try {
      const apiKey = getInMemoryApiKey(workspace.provider);
      const res = await fetch("/api/experiment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: workspace.provider,
          model: workspace.model,
          apiKey,
          approvedFindings,
          assumptions: workspace.assumptions_input,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setGenError(data.error || "Failed to generate experiment.");
        setGenerating(false);
        return;
      }

      setExperimentPlan(data.experiment, data.ai_duration_ms ?? 0, data.usage);
      setGenerating(false);
      router.push("/brief");
    } catch (err) {
      setGenError(err instanceof Error ? err.message : "Network error");
      setGenerating(false);
    }
  };

  const renderCard = (params: {
    id: string;
    type: "cluster" | "assumption";
    title: string;
    finding: string;
    confidence: string;
    limitations: string;
    quotesCount: number;
    contradictCount: number;
  }) => {
    const current = workspace.decisions[params.id];
    const isEditing = editingId === params.id;

    return (
      <div
        key={params.id}
        className={`rounded-lg border bg-white p-5 space-y-3 ${
          current ? "border-zinc-300" : "border-amber-300"
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs text-zinc-500">
                {params.id}
              </span>
              <EvidenceBadge label="AI INFERENCE" />
              <span className="text-xs text-zinc-500">
                Confidence: {params.confidence}
              </span>
              <span className="text-xs text-zinc-500">
                · {params.quotesCount} supporting / {params.contradictCount}{" "}
                contradicting
              </span>
            </div>
            <h3 className="mt-1 text-sm font-semibold text-zinc-950">
              {params.title}
            </h3>
          </div>

          {current ? (
            <span className="rounded bg-zinc-900 px-2 py-0.5 text-[11px] font-medium text-white">
              {current.decision.replaceAll("_", " ")}
            </span>
          ) : (
            <span className="rounded bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-900">
              PENDING DECISION
            </span>
          )}
        </div>

        <p className="text-xs leading-relaxed text-zinc-700">
          {current?.decision === "EDIT" && current.edited_text
            ? current.edited_text
            : params.finding}
        </p>

        <p className="text-[11px] text-zinc-500">
          <span className="font-medium text-zinc-700">Limitations:</span>{" "}
          {params.limitations}
        </p>

        {isEditing && (
          <div className="space-y-2 rounded-md border border-zinc-200 bg-zinc-50 p-3">
            <label className="block text-xs font-medium text-zinc-800">
              Edit finding in your own words:
            </label>
            <textarea
              rows={3}
              value={editDraft}
              onChange={(e) => setEditDraft(e.target.value)}
              className="w-full rounded border border-zinc-300 bg-white p-2 text-xs text-zinc-900"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  saveEdit(
                    params.id,
                    params.type,
                    params.title,
                    params.finding
                  )
                }
                className="rounded bg-zinc-900 px-3 py-1 text-xs font-medium text-white hover:bg-zinc-800"
              >
                Save Edited Finding
              </button>
              <button
                type="button"
                onClick={() => setEditingId(null)}
                className="rounded border border-zinc-300 bg-white px-3 py-1 text-xs font-medium text-zinc-700"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {DECISION_BUTTONS.map((btn) => {
            const Icon = btn.icon;
            const active = current?.decision === btn.type;
            return (
              <button
                key={btn.type}
                type="button"
                onClick={() =>
                  handleDecision(
                    params.id,
                    params.type,
                    params.title,
                    params.finding,
                    btn.type
                  )
                }
                className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                  active
                    ? btn.activeClass
                    : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
                }`}
              >
                <Icon className="h-3 w-3" />
                <span>{btn.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:items-center sm:justify-between">
          <input
            type="text"
            placeholder="Optional founder note (why you accepted, edited, or rejected)..."
            value={noteDrafts[params.id] ?? current?.note ?? ""}
            onChange={(e) =>
              setNoteDrafts((prev) => ({
                ...prev,
                [params.id]: e.target.value,
              }))
            }
            className="w-full rounded border border-zinc-200 px-2.5 py-1 text-xs text-zinc-800 placeholder:text-zinc-400 sm:max-w-md"
          />
          {current && (
            <span className="text-[11px] text-zinc-400">
              Logged {new Date(current.timestamp).toLocaleTimeString()}
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Mandatory Banner */}
      <div className="rounded-lg border border-zinc-900 bg-zinc-900 px-5 py-4 text-white">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold tracking-tight">
              AI proposes. You decide.
            </p>
            <p className="mt-0.5 text-xs text-zinc-300">
              Nothing auto-approves. Experiment generation stays locked until
              every finding below has an explicit human decision.
            </p>
          </div>
          <div className="text-xs font-medium">
            {gate.decidedCount} / {gate.totalItems} decided
          </div>
        </div>
      </div>

      <Stepper stages={workspace.stages} />

      <div className="space-y-4">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
          Assumptions ({workspace.assumptions.length})
        </h2>
        {workspace.assumptions.map((a) =>
          renderCard({
            id: a.assumption_id,
            type: "assumption",
            title: `Assumption (${a.classification}): "${a.assumption}"`,
            finding: a.explanation,
            confidence: a.confidence,
            limitations: a.missing_evidence,
            quotesCount: a.supporting_quotes.length,
            contradictCount: a.contradicting_quotes.length,
          })
        )}

        <h2 className="pt-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
          Problem Clusters ({workspace.clusters.length})
        </h2>
        {workspace.clusters.map((c) =>
          renderCard({
            id: c.cluster_id,
            type: "cluster",
            title: `${c.title} (Score: ${c.scoring.total}/100)`,
            finding: c.summary,
            confidence: c.confidence,
            limitations: c.limitations,
            quotesCount: c.supporting_quotes.length,
            contradictCount: c.contradicting_quotes.length,
          })
        )}
      </div>

      {genError && (
        <div className="flex items-center gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-800">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{genError}</span>
        </div>
      )}

      {/* Gate Footer */}
      <div className="flex flex-col justify-between gap-4 rounded-lg border border-zinc-200 bg-white p-5 sm:flex-row sm:items-center">
        <div>
          {!gate.isUnlocked ? (
            <div className="flex items-center gap-2 text-xs font-medium text-amber-800">
              <Lock className="h-4 w-4" />
              <span>
                Locked: {gate.pendingCount} finding(s) still require your
                decision.
              </span>
            </div>
          ) : approvedFindings.length === 0 ? (
            <div className="flex items-center gap-2 text-xs font-medium text-amber-800">
              <AlertTriangle className="h-4 w-4" />
              <span>
                All findings decided, but 0 were Accepted or Edited. Accept or
                Edit at least 1 finding to generate an experiment, or proceed to
                the Brief.
              </span>
            </div>
          ) : (
            <p className="text-xs font-medium text-emerald-800">
              Gate unlocked: {approvedFindings.length} approved/edited finding(s)
              ready for experiment design.
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {gate.isUnlocked && approvedFindings.length > 0 && (
            <button
              type="button"
              disabled={generating}
              onClick={handleGenerateExperiment}
              className="inline-flex items-center gap-2 rounded-md bg-zinc-900 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
            >
              <FlaskConical className="h-3.5 w-3.5" />
              <span>
                {generating
                  ? "Designing Experiment..."
                  : "Generate Experiment (Approved Findings Only)"}
              </span>
            </button>
          )}

          {gate.isUnlocked && (
            <Link
              href="/brief"
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-3.5 py-2 text-xs font-medium text-zinc-800 hover:bg-zinc-50"
            >
              <span>Go to Brief</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
