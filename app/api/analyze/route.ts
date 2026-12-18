import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  EvidenceItemSchema,
  ProviderIdSchema,
  SourceDocumentSchema,
} from "@/lib/types";
import { runVerifiedAnalysis } from "@/lib/llm/runner";
import { ProviderUnavailableError } from "@/lib/llm/provider";

const AnalyzeRequestSchema = z.object({
  provider: ProviderIdSchema,
  model: z.string().optional(),
  apiKey: z.string().optional(),
  evidence: z.array(EvidenceItemSchema).min(1),
  sources: z.array(SourceDocumentSchema).min(1),
  assumptions: z.array(z.string().min(1)).max(5),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = AnalyzeRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid analysis request payload.",
          details: parsed.error.issues.map((i) => i.message),
        },
        { status: 400 }
      );
    }

    const result = await runVerifiedAnalysis(parsed.data);

    return NextResponse.json({
      clusters: result.verified.clusters,
      assumptions: result.verified.assumptions,
      rejected_by_verifier: result.verified.rejectedCount,
      rejected_reasons: result.verified.rejectedReasons,
      usage: result.usage,
      model: result.model,
      ai_duration_ms: result.aiDurationMs,
    });
  } catch (err) {
    if (err instanceof ProviderUnavailableError) {
      return NextResponse.json(
        {
          error: err.message,
          provider: err.provider,
          hint: err.hint,
          code: "PROVIDER_UNAVAILABLE",
        },
        { status: 503 }
      );
    }
    const msg = err instanceof Error ? err.message : "Unknown server error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
