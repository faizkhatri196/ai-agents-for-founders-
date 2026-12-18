export default function ResponsibleAIPage() {
  const sections = [
    {
      title: "1. What FounderMind Can Do",
      body: "FounderMind deterministically ingests customer research text (TXT, CSV, MD, JSON, or pasted notes), assigns traceable source and evidence IDs (SRC-xxx, EV-xxx), removes exact duplicates, clusters recurring themes, challenges founder assumptions with contradicting quotes, computes transparent component-by-component prioritization scores, and drafts neutral validation experiments.",
    },
    {
      title: "2. What FounderMind Cannot Do",
      body: "FounderMind cannot validate market demand, estimate total addressable market, predict willingness to pay, or make product, hiring, investment, or pricing decisions. It never sends emails, posts externally, or auto-approves findings.",
    },
    {
      title: "3. How Evidence Is Processed & Verified",
      body: "Every quote returned by an LLM is checked deterministically against your ingested source text (normalizing whitespace only). Any quote that is not an exact substring of your sources is dropped and counted in the 'Rejected by verifier' badge. Customer quotes are labeled VERIFIED QUOTE, while AI syntheses are labeled AI INFERENCE.",
    },
    {
      title: "4. How Human Decisions Are Recorded",
      body: "At the mandatory Human Judgment Gate ('AI proposes. You decide.'), every finding requires an explicit ACCEPT, REJECT, EDIT, INSUFFICIENT EVIDENCE, or REQUEST MORE RESEARCH action. FounderMind stores the original AI finding, your decision, any edited text, optional notes, and a timestamp in your browser's localStorage.",
    },
    {
      title: "5. How Incorrect Findings Are Corrected",
      body: "Founders can EDIT any AI-generated summary in their own words or REJECT unsupported findings. Experiment generation uses ONLY accepted or edited findings.",
    },
    {
      title: "6. What Happens When Evidence Conflicts",
      body: "Conflicting statements are preserved side-by-side in 'Contradicting Quotes', deduct points in the deterministic contradiction penalty (-3 pts each, up to -15), and feed the Assumption Challenger's Devil's Advocate box.",
    },
    {
      title: "7. Privacy & Local-First Data Control",
      body: "Workspace state is stored locally in your browser's localStorage. Optional 'Bring Your Own Free Key' credentials are kept in memory only and never written to disk. You can wipe all data anytime in Settings.",
    },
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-zinc-950">
          Responsible AI &amp; Limitations
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          FounderMind doesn&apos;t make decisions for founders. It makes sure
          founders understand the evidence before making decisions.
        </p>
      </div>

      <div className="space-y-4">
        {sections.map((s) => (
          <div
            key={s.title}
            className="rounded-lg border border-zinc-200 bg-white p-5"
          >
            <h2 className="text-sm font-semibold text-zinc-900">{s.title}</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">
              {s.body}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
