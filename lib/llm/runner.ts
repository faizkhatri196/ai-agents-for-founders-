import { z } from "zod";
import {
  ExperimentPlanSchema,
  LLMAnalysisResponseSchema,
  type EvidenceItem,
  type ExperimentPlan,
  type LLMAnalysisResponse,
  type ProviderId,
  type SourceDocument,
  type TokenUsage,
} from "@/lib/types";
import { verifyAnalysisResponse, type VerificationOutcome } from "@/lib/pipeline/verifier";
import { callFreeLLM, ProviderUnavailableError } from "./provider";
import {
  ANALYSIS_SYSTEM_PROMPT,
  buildBatchedAnalysisPrompt,
  buildExperimentPrompt,
  EXPERIMENT_SYSTEM_PROMPT,
} from "./prompts";

export function extractJsonFromText(raw: string): unknown {
  const trimmed = raw.trim();
  // Strip optional markdown code fences
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;

  try {
    return JSON.parse(candidate);
  } catch {
    // Try finding first { ... last }
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start !== -1 && end > start) {
      return JSON.parse(candidate.slice(start, end + 1));
    }
    throw new Error("Response did not contain valid JSON.");
  }
}

export async function callWithSchemaRetry<T>(params: {
  provider: ProviderId;
  model?: string;
  apiKey?: string;
  systemPrompt: string;
  userPrompt: string;
  schema: z.ZodType<T, z.ZodTypeDef, unknown>;
}): Promise<{ data: T; usage: TokenUsage; model: string }> {
  let lastError = "";
  let totalUsage: TokenUsage = {
    calls: 0,
    prompt_tokens: 0,
    completion_tokens: 0,
    total_tokens: 0,
  };
  let usedModel = params.model || "";

  // Initial attempt + 1 retry on malformed JSON / schema validation failure
  for (let attempt = 0; attempt < 2; attempt++) {
    const prompt =
      attempt === 0
        ? params.userPrompt
        : `${params.userPrompt}\n\nIMPORTANT: Your previous output failed JSON schema validation (${lastError}). Return ONLY a valid JSON object matching the exact schema.`;

    const res = await callFreeLLM({
      provider: params.provider,
      model: params.model,
      apiKey: params.apiKey,
      systemPrompt: params.systemPrompt,
      userPrompt: prompt,
    });

    usedModel = res.model;
    totalUsage = {
      calls: totalUsage.calls + 1,
      prompt_tokens: totalUsage.prompt_tokens + res.promptTokens,
      completion_tokens: totalUsage.completion_tokens + res.completionTokens,
      total_tokens: totalUsage.total_tokens + res.totalTokens,
    };

    try {
      const parsedJson = extractJsonFromText(res.text);
      const validated = params.schema.safeParse(parsedJson);
      if (validated.success) {
        return { data: validated.data, usage: totalUsage, model: usedModel };
      }
      lastError = validated.error.issues
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .slice(0, 4)
        .join("; ");
    } catch (err) {
      lastError = err instanceof Error ? err.message : "Invalid JSON";
    }
  }

  throw new ProviderUnavailableError(
    params.provider,
    `Model output failed JSON validation after 1 retry: ${lastError}`,
    "Try running the analysis again, switch to another free provider (Gemini / Groq / Ollama), or use Cached Demo."
  );
}

export async function runVerifiedAnalysis(params: {
  provider: ProviderId;
  model?: string;
  apiKey?: string;
  evidence: EvidenceItem[];
  sources: SourceDocument[];
  assumptions: string[];
}): Promise<{
  verified: VerificationOutcome;
  usage: TokenUsage;
  model: string;
  aiDurationMs: number;
}> {
  const start = Date.now();
  const userPrompt = buildBatchedAnalysisPrompt(
    params.evidence,
    params.assumptions
  );

  const { data, usage, model } =
    await callWithSchemaRetry<LLMAnalysisResponse>({
      provider: params.provider,
      model: params.model,
      apiKey: params.apiKey,
      systemPrompt: ANALYSIS_SYSTEM_PROMPT,
      userPrompt,
      schema: LLMAnalysisResponseSchema,
    });

  const verified = verifyAnalysisResponse(
    data,
    params.evidence,
    params.sources
  );

  return {
    verified,
    usage,
    model,
    aiDurationMs: Date.now() - start,
  };
}

export async function runExperimentGeneration(params: {
  provider: ProviderId;
  model?: string;
  apiKey?: string;
  approvedFindings: Array<{
    id: string;
    type: "cluster" | "assumption";
    text: string;
    note?: string;
  }>;
  assumptions: string[];
}): Promise<{
  experiment: ExperimentPlan;
  usage: TokenUsage;
  model: string;
  aiDurationMs: number;
}> {
  const start = Date.now();
  const userPrompt = buildExperimentPrompt(
    params.approvedFindings,
    params.assumptions
  );

  const { data, usage, model } = await callWithSchemaRetry<ExperimentPlan>({
    provider: params.provider,
    model: params.model,
    apiKey: params.apiKey,
    systemPrompt: EXPERIMENT_SYSTEM_PROMPT,
    userPrompt,
    schema: ExperimentPlanSchema,
  });

  return {
    experiment: data,
    usage,
    model,
    aiDurationMs: Date.now() - start,
  };
}
