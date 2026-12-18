import type { EvidenceItem } from "@/lib/types";

export const ANALYSIS_SYSTEM_PROMPT = `You are FounderMind, an evidence-driven product research analyst.
CRITICAL RULES:
1. Never invent, paraphrase, or alter customer quotations. Every "quote" you return MUST be copied character-for-character from the provided customer evidence items, and MUST reference the exact "evidence_id" (e.g., "EV-001").
2. Distinguish clearly between customer facts and your inferences.
3. Do NOT equate how frequently a problem is mentioned with willingness to pay or commercial value.
4. For every assumption, build a rigorous "devils_advocate" argument using ONLY the provided evidence.
5. Output ONLY valid JSON matching the exact schema requested. No markdown prose outside JSON.`;

export function buildBatchedAnalysisPrompt(
  evidence: EvidenceItem[],
  assumptions: string[]
): string {
  const evidenceLines = evidence
    .map(
      (ev) =>
        `[${ev.evidence_id}] (${ev.source_name} | ${ev.source_location} | ${ev.speaker}): "${ev.quote}"`
    )
    .join("\n");

  const assumptionLines = assumptions
    .map((a, idx) => `ASM-${String(idx + 1).padStart(3, "0")}: ${a}`)
    .join("\n");

  return `Analyze the following verified customer evidence items and founder assumptions.

CUSTOMER EVIDENCE:
${evidenceLines}

FOUNDER ASSUMPTIONS TO CHALLENGE:
${assumptionLines || "(None provided — return an empty assumptions array)"}

Return a single JSON object with this exact structure:
{
  "clusters": [
    {
      "cluster_id": "CL-001",
      "title": "Short descriptive cluster title",
      "category": "pain_point" | "complaint" | "goal" | "motivation" | "feature_request" | "objection" | "workaround" | "unmet_need",
      "summary": "Concise synthesis of what these statements indicate (1-2 sentences)",
      "supporting_quotes": [
        { "evidence_id": "EV-001", "quote": "exact verbatim quote from EV-001" }
      ],
      "contradicting_quotes": [
        { "evidence_id": "EV-002", "quote": "exact verbatim quote from EV-002 if any" }
      ],
      "severity_signal": 1 to 5,
      "urgency_signal": 1 to 5,
      "confidence": "high" | "medium" | "low",
      "limitations": "What this evidence does NOT prove (e.g. small sample, no pricing signal)"
    }
  ],
  "assumptions": [
    {
      "assumption_id": "ASM-001",
      "assumption": "Exact founder assumption text",
      "classification": "Supported" | "Partially supported" | "Contradicted" | "Insufficient evidence",
      "supporting_quotes": [
        { "evidence_id": "EV-001", "quote": "exact verbatim quote from EV-001" }
      ],
      "contradicting_quotes": [
        { "evidence_id": "EV-002", "quote": "exact verbatim quote from EV-002" }
      ],
      "missing_evidence": "What crucial evidence is still missing (e.g. willingness to pay, churn data)",
      "confidence": "high" | "medium" | "low",
      "explanation": "Clear explanation comparing the assumption to the evidence without equating frequency with willingness to pay",
      "confirmation_bias_note": "Potential confirmation bias risk in how the founder framed this assumption",
      "devils_advocate": "The strongest argument AGAINST this assumption using ONLY the provided evidence",
      "neutral_validation_question": "One non-leading, Mom-Test style interview question to test this assumption"
    }
  ]
}`;
}

export const EXPERIMENT_SYSTEM_PROMPT = `You are FounderMind's Experiment Designer.
CRITICAL RULES:
1. Base the experiment ONLY on the human-approved or human-edited findings provided.
2. All 7 interview questions MUST be neutral, non-leading, past-behavior-focused ("Mom Test" style). Never ask "Would you buy..." or "Do you agree that...".
3. Output ONLY valid JSON matching the exact schema requested.`;

export function buildExperimentPrompt(
  approvedFindings: Array<{
    id: string;
    type: "cluster" | "assumption";
    text: string;
    note?: string;
  }>,
  assumptions: string[]
): string {
  const findingsText = approvedFindings
    .map(
      (f) =>
        `- [${f.id} (${f.type})]: ${f.text}${
          f.note ? ` (Founder note: ${f.note})` : ""
        }`
    )
    .join("\n");

  const nextReview = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  return `Design a focused customer validation experiment based ONLY on these founder-approved findings.

FOUNDER-APPROVED FINDINGS:
${findingsText}

ORIGINAL ASSUMPTIONS CONTEXT:
${assumptions.join("; ") || "None"}

Return a single JSON object with this exact structure:
{
  "experiment_id": "EXP-001",
  "research_objective": "Clear, testable research objective",
  "unvalidated_assumption": "The specific unvalidated assumption this experiment tests",
  "target_customer_profile": "Specific customer segment and role to recruit",
  "suggested_experiment": "Concrete 1-2 week validation experiment (e.g. structured discovery + workflow shadow)",
  "interview_questions": [
    "7 neutral, non-leading interview questions"
  ],
  "expected_observations": "What you expect to observe if the hypothesis holds",
  "success_indicators": ["Measurable indicator 1", "Measurable indicator 2"],
  "failure_indicators": ["Measurable falsification signal 1", "Measurable falsification signal 2"],
  "evidence_needed": "Exact behavioral/purchasing evidence required before building",
  "next_review_date": "${nextReview}",
  "based_on_finding_ids": ${JSON.stringify(approvedFindings.map((f) => f.id))}
}`;
}
