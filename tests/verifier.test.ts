import { describe, expect, it } from "vitest";
import { ingestDocuments } from "@/lib/pipeline/ingest";
import { verifyAnalysisResponse } from "@/lib/pipeline/verifier";
import type { LLMAnalysisResponse } from "@/lib/types";

describe("verifyAnalysisResponse (anti-hallucination)", () => {
  const ingest = ingestDocuments([
    {
      name: "notes.txt",
      content:
        "Marcus: Where we lose $4,000 a week is sending a three-person crew to a roof without synced revisions.\nElena: Automated customer follow-ups would help me a lot right now.",
      format: "txt",
    },
  ]);

  it("keeps exact substring quotes and rejects fabricated quotes", () => {
    const llmResponse: LLMAnalysisResponse = {
      clusters: [
        {
          cluster_id: "CL-001",
          title: "Crew Sync Issues",
          category: "pain_point",
          summary: "Crews arrive without updated site revisions.",
          supporting_quotes: [
            {
              evidence_id: "EV-001",
              quote:
                "Where we lose $4,000 a week is sending a three-person crew to a roof without synced revisions.",
            },
            {
              evidence_id: "EV-002",
              quote: "We completely invented this fake customer quote.",
            },
          ],
          contradicting_quotes: [],
          severity_signal: 5,
          urgency_signal: 4,
          confidence: "high",
          limitations: "Small sample.",
        },
      ],
      assumptions: [
        {
          assumption_id: "ASM-001",
          assumption: "Installers need follow-up automation",
          classification: "Supported",
          supporting_quotes: [
            {
              evidence_id: "EV-002",
              quote: "Fabricated quote that never existed in source.",
            },
          ],
          contradicting_quotes: [],
          missing_evidence: "WTP",
          confidence: "low",
          explanation: "Test",
          confirmation_bias_note: "Test",
          devils_advocate: "Test",
          neutral_validation_question: "Test?",
        },
      ],
    };

    const verified = verifyAnalysisResponse(
      llmResponse,
      ingest.evidence,
      ingest.sources
    );

    expect(verified.rejectedCount).toBe(2);
    expect(verified.clusters).toHaveLength(1);
    expect(verified.clusters[0].supporting_quotes).toHaveLength(1);
    expect(verified.clusters[0].supporting_quotes[0].epistemic_label).toBe(
      "VERIFIED QUOTE"
    );
    // Assumption had all quotes rejected -> downgraded to Insufficient evidence
    expect(verified.assumptions[0].classification).toBe(
      "Insufficient evidence"
    );
  });
});
