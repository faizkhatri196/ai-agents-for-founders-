import type {
  AssumptionAnalysis,
  EvidenceItem,
  LLMAnalysisResponse,
  ProblemCluster,
  SourceDocument,
  VerifiedQuoteRef,
} from "@/lib/types";
import { normalizeWhitespace } from "./ingest";
import { computeClusterScore } from "./scoring";

export interface VerificationOutcome {
  clusters: ProblemCluster[];
  assumptions: AssumptionAnalysis[];
  rejectedCount: number;
  rejectedReasons: string[];
}

/**
 * Anti-Hallucination Quote Verifier:
 * Every quote returned by the LLM MUST be an exact substring of an ingested
 * source document (and match the referenced evidence_id if provided),
 * normalizing whitespace only. Any claim whose quote fails verification is
 * dropped and counted in `rejectedCount`.
 */
export function verifyQuoteAgainstSources(
  quote: string,
  evidenceId: string,
  evidenceMap: Map<string, EvidenceItem>,
  normalizedSourceTexts: string[]
): VerifiedQuoteRef | null {
  const normQuote = normalizeWhitespace(quote);
  if (normQuote.length < 8) return null;

  const ev = evidenceMap.get(evidenceId);
  if (ev) {
    const normEvQuote = normalizeWhitespace(ev.quote);
    // Exact substring match against the cited evidence item OR any raw source
    if (
      normEvQuote.includes(normQuote) ||
      normQuote === normEvQuote ||
      normalizedSourceTexts.some((src) => src.includes(normQuote))
    ) {
      return {
        evidence_id: ev.evidence_id,
        source_id: ev.source_id,
        source_name: ev.source_name,
        source_location: ev.source_location,
        speaker: ev.speaker,
        quote: normEvQuote.includes(normQuote) ? normQuote : ev.quote,
        epistemic_label: "VERIFIED QUOTE",
      };
    }
    return null;
  }

  // Fallback: if LLM gave a valid exact substring of a source but mismatched ID,
  // try to locate the matching EvidenceItem
  const inAnySource = normalizedSourceTexts.some((src) =>
    src.includes(normQuote)
  );
  if (!inAnySource) return null;

  for (const item of evidenceMap.values()) {
    if (normalizeWhitespace(item.quote).includes(normQuote)) {
      return {
        evidence_id: item.evidence_id,
        source_id: item.source_id,
        source_name: item.source_name,
        source_location: item.source_location,
        speaker: item.speaker,
        quote: normQuote,
        epistemic_label: "VERIFIED QUOTE",
      };
    }
  }

  return null;
}

export function verifyAnalysisResponse(
  raw: LLMAnalysisResponse,
  evidence: EvidenceItem[],
  sources: SourceDocument[]
): VerificationOutcome {
  const evidenceMap = new Map<string, EvidenceItem>();
  for (const item of evidence) {
    evidenceMap.set(item.evidence_id, item);
  }

  const normalizedSourceTexts = sources.map((s) =>
    normalizeWhitespace(s.raw_text)
  );

  let totalRejected = 0;
  const rejectedReasons: string[] = [];

  const verifyList = (
    items: Array<{ evidence_id: string; quote: string }>,
    contextLabel: string
  ): { verified: VerifiedQuoteRef[]; rejected: number } => {
    const verified: VerifiedQuoteRef[] = [];
    const seenIds = new Set<string>();
    let rejected = 0;

    for (const q of items) {
      const match = verifyQuoteAgainstSources(
        q.quote,
        q.evidence_id,
        evidenceMap,
        normalizedSourceTexts
      );
      if (match) {
        if (!seenIds.has(match.evidence_id)) {
          seenIds.add(match.evidence_id);
          verified.push(match);
        }
      } else {
        rejected++;
        totalRejected++;
        rejectedReasons.push(
          `${contextLabel}: dropped unverified quote (${q.evidence_id}) "${q.quote.slice(0, 60)}..."`
        );
      }
    }

    return { verified, rejected };
  };

  const clusters: ProblemCluster[] = [];
  for (const c of raw.clusters) {
    const sup = verifyList(c.supporting_quotes, `Cluster ${c.cluster_id}`);
    const con = verifyList(c.contradicting_quotes, `Cluster ${c.cluster_id}`);

    // If a cluster has zero verified supporting quotes after verification, drop it
    // unless it had contradicting quotes — never keep unsupported AI claims
    if (sup.verified.length === 0 && con.verified.length === 0) {
      continue;
    }

    const scoring = computeClusterScore({
      supportingCount: sup.verified.length,
      contradictingCount: con.verified.length,
      totalEvidenceCount: evidence.length,
      severitySignal: c.severity_signal,
      urgencySignal: c.urgency_signal,
      uniqueSourceCount: new Set(sup.verified.map((v) => v.source_id)).size,
    });

    clusters.push({
      cluster_id: c.cluster_id,
      title: c.title,
      category: c.category,
      summary: c.summary,
      epistemic_label: "AI INFERENCE",
      supporting_quotes: sup.verified,
      contradicting_quotes: con.verified,
      rejected_quotes_count: sup.rejected + con.rejected,
      severity_signal: c.severity_signal,
      urgency_signal: c.urgency_signal,
      confidence: c.confidence,
      limitations: c.limitations,
      scoring,
    });
  }

  // Sort clusters by deterministic total score descending
  clusters.sort((a, b) => b.scoring.total - a.scoring.total);

  const assumptions: AssumptionAnalysis[] = raw.assumptions.map((a) => {
    const sup = verifyList(
      a.supporting_quotes,
      `Assumption ${a.assumption_id}`
    );
    const con = verifyList(
      a.contradicting_quotes,
      `Assumption ${a.assumption_id}`
    );

    // If all supporting & contradicting quotes were rejected, downgrade classification
    let classification = a.classification;
    if (
      sup.verified.length === 0 &&
      con.verified.length === 0 &&
      classification !== "Insufficient evidence"
    ) {
      classification = "Insufficient evidence";
    }

    return {
      assumption_id: a.assumption_id,
      assumption: a.assumption,
      classification,
      epistemic_label: "AI INFERENCE",
      supporting_quotes: sup.verified,
      contradicting_quotes: con.verified,
      rejected_quotes_count: sup.rejected + con.rejected,
      missing_evidence: a.missing_evidence,
      confidence: a.confidence,
      explanation: a.explanation,
      confirmation_bias_note: a.confirmation_bias_note,
      devils_advocate: a.devils_advocate,
      neutral_validation_question: a.neutral_validation_question,
    };
  });

  return {
    clusters,
    assumptions,
    rejectedCount: totalRejected,
    rejectedReasons,
  };
}
