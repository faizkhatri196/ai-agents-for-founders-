import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { callFreeLLM, ProviderUnavailableError } from "@/lib/llm/provider";
import { callWithSchemaRetry } from "@/lib/llm/runner";

describe("Equal Access LLM Provider & Retry", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.GEMINI_API_KEY;
  });

  it("throws ProviderUnavailableError when provider key is missing", async () => {
    delete process.env.GEMINI_API_KEY;
    await expect(
      callFreeLLM({
        provider: "gemini",
        systemPrompt: "sys",
        userPrompt: "usr",
      })
    ).rejects.toBeInstanceOf(ProviderUnavailableError);
  });

  it("retries once on malformed JSON and throws clear error if still invalid", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [{ content: { parts: [{ text: "NOT_VALID_JSON" }] } }],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      callWithSchemaRetry({
        provider: "gemini",
        systemPrompt: "sys",
        userPrompt: "usr",
        schema: z.object({ ok: z.boolean() }),
      })
    ).rejects.toThrow(/failed JSON validation after 1 retry/i);

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
