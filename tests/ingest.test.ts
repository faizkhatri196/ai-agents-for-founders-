import { describe, expect, it } from "vitest";
import { ingestDocuments } from "@/lib/pipeline/ingest";
import syntheticInterviews from "@/data/synthetic-solar-interviews.json";

describe("ingestDocuments", () => {
  it("extracts statements from JSON, assigns SRC/EV IDs, and removes exact duplicates", () => {
    const res = ingestDocuments([
      {
        name: "synthetic-solar-interviews.json",
        content: JSON.stringify(syntheticInterviews),
        format: "json",
        is_synthetic: true,
      },
    ]);

    expect(res.sources).toHaveLength(1);
    expect(res.sources[0].source_id).toBe("SRC-001");
    // 18 records in synthetic dataset, 1 exact duplicate (INT-18 === INT-02)
    expect(res.duplicates_removed).toBe(1);
    expect(res.evidence).toHaveLength(17);
    expect(res.evidence[0].evidence_id).toBe("EV-001");
    expect(res.evidence[0].evidence_type).toBe("customer_statement");
  });

  it("parses CSV and skips empty documents with a warning", () => {
    const csv = `speaker,quote\n"Alice","Our crew waits two hours for permits every week."\n"Bob","We already have HubSpot for email follow ups."`;
    const res = ingestDocuments([
      { name: "empty.txt", content: "   " },
      { name: "interviews.csv", content: csv, format: "csv" },
    ]);

    expect(res.warnings.length).toBeGreaterThanOrEqual(1);
    expect(res.sources).toHaveLength(1);
    expect(res.evidence).toHaveLength(2);
    expect(res.evidence[0].speaker).toBe("Alice");
    expect(res.evidence[0].source_location).toBe("Row 2");
  });
});
