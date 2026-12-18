import syntheticInterviews from "@/data/synthetic-solar-interviews.json";
import sampleRun from "@/data/sample-run.json";
import { ingestDocuments } from "@/lib/pipeline/ingest";
import { computeClusterScore } from "@/lib/pipeline/scoring";
import { computeTimeSaved } from "@/lib/pipeline/timeSaved";
import type {
  AssumptionAnalysis,
  ProblemCluster,
  WorkspaceState,
} from "@/lib/types";

export function buildDemoWorkspace(
  manualBaselineMinutes = 480
): WorkspaceState {
  const ingest = ingestDocuments([
    {
      name: "synthetic-solar-interviews.json",
      content: JSON.stringify(syntheticInterviews, null, 2),
      format: "json",
      is_synthetic: true,
    },
  ]);

  const clusters: ProblemCluster[] = (
    sampleRun.clusters as Array<Omit<ProblemCluster, "scoring">>
  ).map((c) => ({
    ...c,
    scoring: computeClusterScore({
      supportingCount: c.supporting_quotes.length,
      contradictingCount: c.contradicting_quotes.length,
      totalEvidenceCount: ingest.evidence.length,
      severitySignal: c.severity_signal,
      urgencySignal: c.urgency_signal,
      uniqueSourceCount: new Set(c.supporting_quotes.map((q) => q.source_id))
        .size,
    }),
  }));

  const now = new Date().toISOString();

  return {
    run_id: sampleRun.run_id,
    is_demo: true,
    provider: "demo",
    model: sampleRun.model,
    assumptions_input: sampleRun.assumptions_input,
    sources: ingest.sources,
    evidence: ingest.evidence,
    duplicates_removed: ingest.duplicates_removed,
    ingest_warnings: ingest.warnings,
    clusters,
    assumptions: sampleRun.assumptions as AssumptionAnalysis[],
    rejected_by_verifier: sampleRun.rejected_by_verifier,
    decisions: {}, // Human Gate starts completely undecided — nothing auto-approves!
    experiment: null,
    final_decision: null,
    time_metrics: computeTimeSaved({
      manualBaselineMinutes,
      aiProcessingMs: sampleRun.ai_duration_ms,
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
    token_usage: sampleRun.token_usage,
    error_message: null,
    created_at: now,
    updated_at: now,
  };
}
