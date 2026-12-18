import { NextResponse } from "next/server";
import { DEFAULT_MODELS } from "@/lib/llm/provider";

export async function GET() {
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY?.trim());
  const groqConfigured = Boolean(process.env.GROQ_API_KEY?.trim());
  const ollamaBaseUrl = (
    process.env.OLLAMA_BASE_URL || "http://localhost:11434"
  ).replace(/\/$/, "");

  let ollamaReachable = false;
  try {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 1500);
    const res = await fetch(`${ollamaBaseUrl}/api/tags`, {
      signal: controller.signal,
    });
    clearTimeout(t);
    ollamaReachable = res.ok;
  } catch {
    ollamaReachable = false;
  }

  return NextResponse.json({
    defaultProvider: process.env.FOUNDERMIND_DEFAULT_PROVIDER || "gemini",
    providers: {
      gemini: {
        configured: geminiConfigured,
        model: DEFAULT_MODELS.gemini,
        freeTier: true,
      },
      groq: {
        configured: groqConfigured,
        model: DEFAULT_MODELS.groq,
        freeTier: true,
      },
      ollama: {
        configured: ollamaReachable,
        baseUrl: ollamaBaseUrl,
        model: DEFAULT_MODELS.ollama,
        freeTier: true,
      },
      demo: {
        configured: true,
        model: DEFAULT_MODELS.demo,
        freeTier: true,
      },
    },
  });
}
