import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ProviderIdSchema } from "@/lib/types";
import { runExperimentGeneration } from "@/lib/llm/runner";
import { ProviderUnavailableError } from "@/lib/llm/provider";

const ExperimentRequestSchema = z.object({
  provider: ProviderIdSchema,
  model: z.string().optional(),
  apiKey: z.string().optional(),
  approvedFindings: z
    .array(
      z.object({
        id: z.string(),
        type: z.enum(["cluster", "assumption"]),
        text: z.string().min(1),
        note: z.string().optional(),
      })
    )
    .min(1),
  assumptions: z.array(z.string()).default([]),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = ExperimentRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            "At least one ACCEPTED or EDITED finding is required before generating an experiment.",
          details: parsed.error.issues.map((i) => i.message),
        },
        { status: 400 }
      );
    }

    const result = await runExperimentGeneration(parsed.data);

    return NextResponse.json({
      experiment: result.experiment,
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
