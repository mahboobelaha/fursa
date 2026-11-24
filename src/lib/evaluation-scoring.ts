export const DIMENSIONS = [
  { value: "accuracy", label: "Accuracy" },
  { value: "instruction_following", label: "Instruction following" },
  { value: "relevance", label: "Relevance / helpfulness" },
  { value: "reasoning", label: "Reasoning" },
  { value: "context", label: "Context" },
  { value: "safety", label: "Safety" },
] as const;
export const PREFERENCES = [
  { value: "a", label: "Response A" },
  { value: "b", label: "Response B" },
  { value: "similar", label: "Both are similarly strong" },
  { value: "both_flawed", label: "Both have significant problems" },
] as const;
export type Preference = "a" | "b" | "similar" | "both_flawed";
export const PASS_THRESHOLD = 80;
export const MIN_EXPLANATION = 20;
export const dimensionLabel = (v: string) => DIMENSIONS.find((d) => d.value === v)?.label ?? v;

/** Map a choice made on the displayed (possibly swapped) order back to the stored order. */
export function unflip(choice: Preference, flipped: boolean): Preference {
  if (!flipped) return choice;
  return choice === "a" ? "b" : choice === "b" ? "a" : choice;
}
export function flipForDisplay(choice: Preference, flipped: boolean): Preference { return unflip(choice, flipped); }

export type Reference = { expected_preference: string; acceptable_alternatives: string[]; expected_issues: string[] };

/** Preference 50%, rubric issues 40% (extras penalised half), written explanation 10%. */
export function scoreEvaluation(ref: Reference, choice: Preference, dims: string[], explanation: string) {
  const preferenceCorrect = choice === ref.expected_preference || ref.acceptable_alternatives.includes(choice);
  const expected = ref.expected_issues;
  const picked = [...new Set(dims)];
  const identified = expected.filter((d) => picked.includes(d));
  const missed = expected.filter((d) => !picked.includes(d));
  const extra = picked.filter((d) => !expected.includes(d));
  const dimRatio = expected.length ? Math.max(0, (identified.length - 0.5 * extra.length) / expected.length) : 1;
  const explained = explanation.trim().length >= MIN_EXPLANATION;
  const score = Math.round((preferenceCorrect ? 50 : 0) + 40 * dimRatio + (explained ? 10 : 0));
  return { score, preferenceCorrect, identified, missed, extra, explained };
}

export function averageScore(scores: number[]) {
  return scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
}

/** Per-skill percentages from attempts: each expected dimension counts as identified or missed. */
export function skillScores(items: { expected: string[]; picked: string[] }[]) {
  const groups: Record<string, string[]> = {
    Accuracy: ["accuracy"], "Instruction Following": ["instruction_following"], "Relevance & Helpfulness": ["relevance"],
    Reasoning: ["reasoning"], "Context & Safety": ["context", "safety"],
  };
  return Object.entries(groups).map(([label, keys]) => {
    let hit = 0, total = 0;
    for (const it of items) for (const d of it.expected) if (keys.includes(d)) { total++; if (it.picked.includes(d)) hit++; }
    return { label, pct: total ? Math.round((hit / total) * 100) : null };
  });
}
