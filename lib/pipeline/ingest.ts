import type { EvidenceItem, IngestResult, SourceDocument } from "@/lib/types";

export interface RawDocumentInput {
  name: string;
  content: string;
  format?: "txt" | "csv" | "paste" | "json";
  is_synthetic?: boolean;
}

const MAX_DOC_CHARS = 150_000;

export function normalizeWhitespace(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function dedupeKey(text: string): string {
  return normalizeWhitespace(text)
    .toLowerCase()
    .replace(/^["'“”]+|["'“”]+$/g, "");
}

function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = "";
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    const next = csvText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        currentRow.push(currentField);
        currentField = "";
      } else if (ch === "\n" || (ch === "\r" && next === "\n")) {
        currentRow.push(currentField);
        if (currentRow.some((cell) => cell.trim().length > 0)) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentField = "";
        if (ch === "\r") i++;
      } else if (ch !== "\r") {
        currentField += ch;
      }
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    if (currentRow.some((cell) => cell.trim().length > 0)) {
      rows.push(currentRow);
    }
  }

  return rows;
}

function detectFormat(input: RawDocumentInput): "txt" | "csv" | "paste" | "json" {
  if (input.format) return input.format;
  const lower = input.name.toLowerCase();
  if (lower.endsWith(".csv")) return "csv";
  if (lower.endsWith(".json")) return "json";
  if (lower.endsWith(".txt") || lower.endsWith(".md")) return "txt";
  return "paste";
}

function extractFromCsv(
  content: string,
  sourceId: string,
  sourceName: string
): Array<{ speaker: string; quote: string; location: string }> {
  const rows = parseCsvRows(content);
  if (rows.length === 0) return [];

  const header = rows[0].map((h) => h.trim().toLowerCase());
  const speakerIdx = header.findIndex((h) =>
    ["speaker", "customer", "name", "interviewee", "respondent", "role"].some(
      (k) => h.includes(k)
    )
  );
  const quoteIdx = header.findIndex((h) =>
    [
      "quote",
      "statement",
      "feedback",
      "transcript",
      "response",
      "notes",
      "comment",
      "text",
    ].some((k) => h.includes(k))
  );

  const hasHeader = speakerIdx !== -1 || quoteIdx !== -1;
  const startRow = hasHeader ? 1 : 0;
  const results: Array<{ speaker: string; quote: string; location: string }> =
    [];

  for (let r = startRow; r < rows.length; r++) {
    const row = rows[r];
    const speaker =
      speakerIdx !== -1 && row[speakerIdx]?.trim()
        ? row[speakerIdx].trim()
        : `Respondent ${r}`;
    const quote =
      quoteIdx !== -1
        ? (row[quoteIdx] ?? "").trim()
        : row
            .filter((_, idx) => idx !== speakerIdx)
            .map((c) => c.trim())
            .filter(Boolean)
            .join(" — ");

    if (quote.length >= 12) {
      results.push({
        speaker,
        quote: normalizeWhitespace(quote),
        location: `Row ${r + 1}`,
      });
    }
  }

  return results;
}

function extractFromJson(
  content: string
): Array<{ speaker: string; quote: string; location: string }> | null {
  try {
    const parsed = JSON.parse(content);
    if (!Array.isArray(parsed)) return null;
    const results: Array<{ speaker: string; quote: string; location: string }> =
      [];
    parsed.forEach((item, idx) => {
      if (typeof item === "string" && item.trim().length >= 12) {
        results.push({
          speaker: `Customer ${idx + 1}`,
          quote: normalizeWhitespace(item),
          location: `Record ${idx + 1}`,
        });
      } else if (item && typeof item === "object") {
        const rec = item as Record<string, unknown>;
        const speaker = String(
          rec.speaker ||
            rec.customer ||
            rec.name ||
            rec.interviewee ||
            `Customer ${idx + 1}`
        ).trim();
        const rawText = String(
          rec.quote ||
            rec.transcript ||
            rec.statement ||
            rec.feedback ||
            rec.notes ||
            ""
        ).trim();
        if (rawText.length >= 12) {
          // Split multi-sentence transcripts into individual statements if separated by newlines
          const parts = rawText
            .split(/\n+/)
            .map((p) => normalizeWhitespace(p))
            .filter((p) => p.length >= 12);
          parts.forEach((part, pIdx) => {
            results.push({
              speaker,
              quote: part,
              location:
                parts.length > 1
                  ? `Record ${idx + 1}, Part ${pIdx + 1}`
                  : `Record ${idx + 1}`,
            });
          });
        }
      }
    });
    return results;
  } catch {
    return null;
  }
}

function extractFromPlainText(
  content: string
): Array<{ speaker: string; quote: string; location: string }> {
  const lines = content.split(/\r?\n/);
  const results: Array<{ speaker: string; quote: string; location: string }> =
    [];
  let currentSpeaker = "Customer";

  lines.forEach((rawLine, index) => {
    const trimmed = normalizeWhitespace(rawLine);
    if (!trimmed) return;

    // Skip obvious markdown headings or pure metadata dividers
    if (/^#{1,6}\s/.test(trimmed) || /^[-=]{3,}$/.test(trimmed)) {
      return;
    }

    // Check for "Speaker: statement" or "[Speaker]: statement"
    const speakerMatch = trimmed.match(
      /^\[?([A-Za-z][A-Za-z0-9\s._-]{1,40})\]?\s*:\s+(.+)$/
    );
    if (speakerMatch) {
      const label = speakerMatch[1].trim();
      const body = normalizeWhitespace(speakerMatch[2]);
      const lowerLabel = label.toLowerCase();
      // Skip pure interviewer question lines if labeled Interviewer / Q
      if (
        lowerLabel === "interviewer" ||
        lowerLabel === "q" ||
        lowerLabel === "question"
      ) {
        return;
      }
      currentSpeaker = label;
      if (body.length >= 12) {
        results.push({
          speaker: currentSpeaker,
          quote: body,
          location: `Line ${index + 1}`,
        });
      }
      return;
    }

    // Bullet points or plain lines
    const cleaned = trimmed.replace(/^[-*•]\s+/, "");
    if (cleaned.length >= 15) {
      results.push({
        speaker: currentSpeaker,
        quote: cleaned,
        location: `Line ${index + 1}`,
      });
    }
  });

  return results;
}

export function ingestDocuments(inputs: RawDocumentInput[]): IngestResult {
  const sources: SourceDocument[] = [];
  const evidence: EvidenceItem[] = [];
  const warnings: string[] = [];
  const seenQuotes = new Set<string>();
  let duplicatesRemoved = 0;

  let sourceCounter = 1;
  let evidenceCounter = 1;

  for (const input of inputs) {
    const name = input.name.trim() || `Document ${sourceCounter}`;
    let content = input.content ?? "";

    if (!content.trim()) {
      warnings.push(`Skipped empty document "${name}".`);
      continue;
    }

    if (content.length > MAX_DOC_CHARS) {
      warnings.push(
        `Document "${name}" exceeded ${MAX_DOC_CHARS.toLocaleString()} characters and was truncated.`
      );
      content = content.slice(0, MAX_DOC_CHARS);
    }

    const format = detectFormat(input);
    const sourceId = `SRC-${String(sourceCounter).padStart(3, "0")}`;
    sourceCounter++;

    let extracted: Array<{ speaker: string; quote: string; location: string }> =
      [];

    if (format === "csv") {
      extracted = extractFromCsv(content, sourceId, name);
    } else if (format === "json") {
      const jsonItems = extractFromJson(content);
      if (jsonItems) {
        extracted = jsonItems;
      } else {
        warnings.push(
          `Document "${name}" had invalid JSON structure; parsed as plain text.`
        );
        extracted = extractFromPlainText(content);
      }
    } else {
      extracted = extractFromPlainText(content);
    }

    let docStatementCount = 0;
    for (const item of extracted) {
      const key = dedupeKey(item.quote);
      if (seenQuotes.has(key)) {
        duplicatesRemoved++;
        continue;
      }
      seenQuotes.add(key);

      const evidenceId = `EV-${String(evidenceCounter).padStart(3, "0")}`;
      evidenceCounter++;
      docStatementCount++;

      evidence.push({
        evidence_id: evidenceId,
        source_id: sourceId,
        source_name: name,
        source_location: item.location,
        speaker: item.speaker,
        quote: item.quote,
        evidence_type: "customer_statement",
      });
    }

    if (docStatementCount === 0 && extracted.length === 0) {
      warnings.push(
        `No customer statements (>= 12 chars) could be extracted from "${name}".`
      );
    }

    sources.push({
      source_id: sourceId,
      source_name: name,
      format,
      char_count: content.length,
      statement_count: docStatementCount,
      raw_text: content,
      is_synthetic: input.is_synthetic,
    });
  }

  return {
    sources,
    evidence,
    duplicates_removed: duplicatesRemoved,
    warnings,
  };
}
