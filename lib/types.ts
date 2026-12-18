import { z } from "zod";

export const ProviderIdSchema = z.enum(["gemini", "groq", "ollama", "demo"]);
export type ProviderId = z.infer<typeof ProviderIdSchema>;

export const EpistemicLabelSchema = z.enum([
  "VERIFIED QUOTE",
  "AI INFERENCE",
  "UNKNOWN",
]);
export type EpistemicLabel = z.infer<typeof EpistemicLabelSchema>;

export const EvidenceItemSchema = z.object({
  evidence_id: z.string(), // e.g. EV-001
  source_id: z.string(), // e.g. SRC-001
  source_name: z.string(),
  source_location: z.string(), // e.g. "Line 4" or "Row 2"
  speaker: z.string(),
  quote: z.string().min(1),
  evidence_type: z.literal("customer_statement"),
});
export type EvidenceItem = z.infer<typeof EvidenceItemSchema>;

export const SourceDocumentSchema = z.object({
  source_id: z.string(),
  source_name: z.string(),
  format: z.enum(["txt", "csv", "paste", "json"]),
  char_count: z.number().int().nonnegative(),
  statement_count: z.number().int().nonnegative(),
  raw_text: z.string(),
  is_synthetic: z.boolean().optional(),
});
export type SourceDocument = z.infer<typeof SourceDocumentSchema>;

export interface IngestResult {
  sources: SourceDocument[];
  evidence: EvidenceItem[];
  duplicates_removed: number;
  warnings: string[];
}

export const ScoringBreakdownSchema = z.object({
  frequency: z.number().min(0).max(25),
  severity: z.number().min(0).max(25),
  urgency: z.number().min(0).max(20),
  evidence_quality: z.number().min(0).max(20),
  contradiction_penalty: z.number().min(-15).max(0),
  total: z.number().min(0).max(100),
  label: z.literal(
    "Exploratory prioritization aid, not validated market demand"
  ),
});
export type ScoringBreakdown = z.infer<typeof ScoringBreakdownSchema>;

export const ClusterCategorySchema = z.enum([
  "pain_point",
  "complaint",
  "goal",
  "motivation",
  "feature_request",
  "objection",
  "workaround",
  "unmet_need",
]);

export const ConfidenceLevelSchema = z.enum(["high", "medium", "low"]);

// Raw LLM output for a cluster before deterministic verification & scoring
export const LLMClusterSchema = z.object({
  cluster_id: z.string(),
  title: z.string().min(2),
  category: ClusterCategorySchema,
  summary: z.string().min(5),
  supporting_quotes: z.array(
    z.object({
      evidence_id: z.string(),
      quote: z.string(),
    })
  ),
  contradicting_quotes: z
    .array(
      z.object({
        evidence_id: z.string(),
        quote: z.string(),
      })
    )
    .default([]),
  severity_signal: z.number().min(1).max(5),
  urgency_signal: z.number().min(1).max(5),
  confidence: ConfidenceLevelSchema,
  limitations: z.string(),
});
export type LLMCluster = z.infer<typeof LLMClusterSchema>;

export interface VerifiedQuoteRef {
  evidence_id: string;
  source_id: string;
  source_name: string;
  source_location: string;
  speaker: string;
  quote: string;
  epistemic_label: "VERIFIED QUOTE";
}

export interface ProblemCluster {
  cluster_id: string;
  title: string;
  category: z.infer<typeof ClusterCategorySchema>;
  summary: string;
  epistemic_label: "AI INFERENCE";
  supporting_quotes: VerifiedQuoteRef[];
  contradicting_quotes: VerifiedQuoteRef[];
  rejected_quotes_count: number;
  severity_signal: number;
  urgency_signal: number;
  confidence: z.infer<typeof ConfidenceLevelSchema>;
  limitations: string;
  scoring: ScoringBreakdown;
}

export const AssumptionClassificationSchema = z.enum([
  "Supported",
  "Partially supported",
  "Contradicted",
  "Insufficient evidence",
]);

export const LLMAssumptionSchema = z.object({
  assumption_id: z.string(),
  assumption: z.string(),
  classification: AssumptionClassificationSchema,
  supporting_quotes: z
    .array(
      z.object({
        evidence_id: z.string(),
        quote: z.string(),
      })
    )
    .default([]),
  contradicting_quotes: z
    .array(
      z.object({
        evidence_id: z.string(),
        quote: z.string(),
      })
    )
    .default([]),
  missing_evidence: z.string(),
  confidence: ConfidenceLevelSchema,
  explanation: z.string(),
  confirmation_bias_note: z.string(),
  devils_advocate: z.string(),
  neutral_validation_question: z.string(),
});
export type LLMAssumption = z.infer<typeof LLMAssumptionSchema>;

export interface AssumptionAnalysis {
  assumption_id: string;
  assumption: string;
  classification: z.infer<typeof AssumptionClassificationSchema>;
  epistemic_label: "AI INFERENCE";
  supporting_quotes: VerifiedQuoteRef[];
  contradicting_quotes: VerifiedQuoteRef[];
  rejected_quotes_count: number;
  missing_evidence: string;
  confidence: z.infer<typeof ConfidenceLevelSchema>;
  explanation: string;
  confirmation_bias_note: string;
  devils_advocate: string;
  neutral_validation_question: string;
}

export const LLMAnalysisResponseSchema = z.object({
  clusters: z.array(LLMClusterSchema).min(1),
  assumptions: z.array(LLMAssumptionSchema),
});
export type LLMAnalysisResponse = z.infer<typeof LLMAnalysisResponseSchema>;

export const HumanDecisionTypeSchema = z.enum([
  "ACCEPT",
  "REJECT",
  "EDIT",
  "INSUFFICIENT_EVIDENCE",
  "REQUEST_MORE_RESEARCH",
]);
export type HumanDecisionType = z.infer<typeof HumanDecisionTypeSchema>;

export const HumanGateDecisionSchema = z.object({
  target_id: z.string(),
  target_type: z.enum(["cluster", "assumption"]),
  target_title: z.string(),
  original_ai_finding: z.string(),
  decision: HumanDecisionTypeSchema,
  edited_text: z.string().optional(),
  note: z.string().optional(),
  timestamp: z.string(),
});
export type HumanGateDecision = z.infer<typeof HumanGateDecisionSchema>;

export const ExperimentPlanSchema = z.object({
  experiment_id: z.string(),
  research_objective: z.string(),
  unvalidated_assumption: z.string(),
  target_customer_profile: z.string(),
  suggested_experiment: z.string(),
  interview_questions: z.array(z.string()).min(5).max(10),
  expected_observations: z.string(),
  success_indicators: z.array(z.string()).min(1),
  failure_indicators: z.array(z.string()).min(1),
  evidence_needed: z.string(),
  next_review_date: z.string(),
  based_on_finding_ids: z.array(z.string()).default([]),
});
export type ExperimentPlan = z.infer<typeof ExperimentPlanSchema>;

export const FinalFounderDecisionSchema = z.object({
  verdict: z.enum(["GO", "PIVOT", "KILL"]),
  reasoning: z.string().min(20),
  decided_at: z.string(),
});
export type FinalFounderDecision = z.infer<typeof FinalFounderDecisionSchema>;

export interface TimeMetrics {
  manual_baseline_minutes: number; // ESTIMATED by user (default 480 = 8h)
  ai_processing_ms: number; // MEASURED
  human_review_ms: number; // MEASURED
  total_assisted_minutes: number; // MEASURED
  time_saved_minutes: number; // DERIVED (ESTIMATED - MEASURED)
  reduction_percent: number; // DERIVED
}

export type PipelineStageStatus =
  | "idle"
  | "running"
  | "completed"
  | "blocked"
  | "error";

export interface PipelineStages {
  ingest: PipelineStageStatus;
  extract: PipelineStageStatus;
  cluster: PipelineStageStatus;
  challenge: PipelineStageStatus;
  human_gate: PipelineStageStatus;
  experiment: PipelineStageStatus;
  brief: PipelineStageStatus;
}

export interface TokenUsage {
  calls: number;
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
}

export interface WorkspaceState {
  run_id: string;
  is_demo: boolean;
  provider: ProviderId;
  model: string;
  assumptions_input: string[];
  sources: SourceDocument[];
  evidence: EvidenceItem[];
  duplicates_removed: number;
  ingest_warnings: string[];
  clusters: ProblemCluster[];
  assumptions: AssumptionAnalysis[];
  rejected_by_verifier: number;
  decisions: Record<string, HumanGateDecision>;
  experiment: ExperimentPlan | null;
  final_decision: FinalFounderDecision | null;
  time_metrics: TimeMetrics;
  stages: PipelineStages;
  token_usage: TokenUsage;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}
