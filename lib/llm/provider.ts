import type { ProviderId } from "@/lib/types";

export interface LLMCallOptions {
  provider: ProviderId;
  model?: string;
  apiKey?: string; // Optional in-memory BYOK; never persisted to disk
  systemPrompt: string;
  userPrompt: string;
  timeoutMs?: number;
}

export interface LLMCallResult {
  text: string;
  model: string;
  provider: ProviderId;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export class ProviderUnavailableError extends Error {
  public readonly provider: ProviderId;
  public readonly hint: string;

  constructor(provider: ProviderId, message: string, hint: string) {
    super(message);
    this.name = "ProviderUnavailableError";
    this.provider = provider;
    this.hint = hint;
  }
}

export const DEFAULT_MODELS: Record<ProviderId, string> = {
  gemini: "gemini-2.5-flash",
  groq: "llama-3.3-70b-versatile",
  ollama: process.env.OLLAMA_MODEL || "qwen3:4b",
  demo: "cached-sample-run-v1",
};

export function getProviderKey(
  provider: ProviderId,
  inMemoryKey?: string
): string | undefined {
  if (inMemoryKey && inMemoryKey.trim().length > 0) {
    return inMemoryKey.trim();
  }
  if (provider === "gemini") return process.env.GEMINI_API_KEY?.trim();
  if (provider === "groq") return process.env.GROQ_API_KEY?.trim();
  return undefined;
}

export async function callFreeLLM(
  options: LLMCallOptions
): Promise<LLMCallResult> {
  const timeoutMs = options.timeoutMs ?? 45_000;
  const model = options.model || DEFAULT_MODELS[options.provider];

  if (options.provider === "demo") {
    throw new ProviderUnavailableError(
      "demo",
      "Cached demo provider does not execute live LLM calls.",
      "Use the 'Load Demo' action to replay data/sample-run.json, or switch to Gemini, Groq, or Ollama."
    );
  }

  if (options.provider === "gemini") {
    const key = getProviderKey("gemini", options.apiKey);
    if (!key) {
      throw new ProviderUnavailableError(
        "gemini",
        "Gemini free-tier API key is not configured.",
        "Add GEMINI_API_KEY to .env.local, paste a free Google AI Studio key in Settings (kept in memory only), or switch to Cached Demo."
      );
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(key)}`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: options.systemPrompt }],
          },
          contents: [
            {
              role: "user",
              parts: [{ text: options.userPrompt }],
            },
          ],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: "application/json",
          },
        }),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => res.statusText);
        throw new ProviderUnavailableError(
          "gemini",
          `Gemini API returned ${res.status}: ${errText.slice(0, 200)}`,
          "Check your free-tier quota or API key, retry, or switch to Groq / Ollama / Cached Demo."
        );
      }

      const data = await res.json();
      const text =
        data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
      const usage = data?.usageMetadata ?? {};
      const promptTokens = Number(usage.promptTokenCount ?? 0);
      const completionTokens = Number(usage.candidatesTokenCount ?? 0);

      if (!text) {
        throw new ProviderUnavailableError(
          "gemini",
          "Gemini returned an empty response.",
          "Retry the request or switch to another free provider."
        );
      }

      return {
        text,
        model,
        provider: "gemini",
        promptTokens,
        completionTokens,
        totalTokens: promptTokens + completionTokens,
      };
    } catch (err) {
      if (err instanceof ProviderUnavailableError) throw err;
      const msg = err instanceof Error ? err.message : String(err);
      throw new ProviderUnavailableError(
        "gemini",
        `Failed to reach Gemini API: ${msg}`,
        "Verify your internet connection, retry, or switch to Ollama / Cached Demo."
      );
    } finally {
      clearTimeout(timer);
    }
  }

  if (options.provider === "groq") {
    const key = getProviderKey("groq", options.apiKey);
    if (!key) {
      throw new ProviderUnavailableError(
        "groq",
        "Groq free-tier API key is not configured.",
        "Add GROQ_API_KEY to .env.local, paste a free Groq key in Settings (kept in memory only), or switch to Cached Demo."
      );
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetch(
        "https://api.groq.com/openai/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${key}`,
          },
          signal: controller.signal,
          body: JSON.stringify({
            model,
            temperature: 0.2,
            response_format: { type: "json_object" },
            messages: [
              { role: "system", content: options.systemPrompt },
              { role: "user", content: options.userPrompt },
            ],
          }),
        }
      );

      if (!res.ok) {
        const errText = await res.text().catch(() => res.statusText);
        throw new ProviderUnavailableError(
          "groq",
          `Groq API returned ${res.status}: ${errText.slice(0, 200)}`,
          "Check your Groq free-tier rate limit or key, retry, or switch to Gemini / Ollama / Cached Demo."
        );
      }

      const data = await res.json();
      const text = data?.choices?.[0]?.message?.content ?? "";
      const usage = data?.usage ?? {};
      const promptTokens = Number(usage.prompt_tokens ?? 0);
      const completionTokens = Number(usage.completion_tokens ?? 0);

      if (!text) {
        throw new ProviderUnavailableError(
          "groq",
          "Groq returned an empty response.",
          "Retry the request or switch to another free provider."
        );
      }

      return {
        text,
        model,
        provider: "groq",
        promptTokens,
        completionTokens,
        totalTokens: promptTokens + completionTokens,
      };
    } catch (err) {
      if (err instanceof ProviderUnavailableError) throw err;
      const msg = err instanceof Error ? err.message : String(err);
      throw new ProviderUnavailableError(
        "groq",
        `Failed to reach Groq API: ${msg}`,
        "Verify your internet connection, retry, or switch to Cached Demo."
      );
    } finally {
      clearTimeout(timer);
    }
  }

  // Ollama local provider
  const baseUrl = (
    process.env.OLLAMA_BASE_URL || "http://localhost:11434"
  ).replace(/\/$/, "");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        stream: false,
        format: "json",
        options: { temperature: 0.2 },
        messages: [
          { role: "system", content: options.systemPrompt },
          { role: "user", content: options.userPrompt },
        ],
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => res.statusText);
      throw new ProviderUnavailableError(
        "ollama",
        `Ollama returned ${res.status}: ${errText.slice(0, 200)}`,
        `Ensure Ollama is running locally and pull the model: ollama pull ${model}`
      );
    }

    const data = await res.json();
    const text = data?.message?.content ?? "";
    const promptTokens = Number(data?.prompt_eval_count ?? 0);
    const completionTokens = Number(data?.eval_count ?? 0);

    if (!text) {
      throw new ProviderUnavailableError(
        "ollama",
        "Ollama returned an empty response.",
        `Check that model "${model}" is loaded (ollama run ${model}), or switch to Gemini / Groq / Cached Demo.`
      );
    }

    return {
      text,
      model,
      provider: "ollama",
      promptTokens,
      completionTokens,
      totalTokens: promptTokens + completionTokens,
    };
  } catch (err) {
    if (err instanceof ProviderUnavailableError) throw err;
    const msg = err instanceof Error ? err.message : String(err);
    throw new ProviderUnavailableError(
      "ollama",
      `Ollama is unavailable at ${baseUrl}: ${msg}`,
      `Start Ollama locally ("ollama serve") and run "ollama pull ${model}", or switch to Gemini / Groq / Cached Demo.`
    );
  } finally {
    clearTimeout(timer);
  }
}
