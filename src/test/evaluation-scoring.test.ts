import { describe, expect, it } from "vitest";
import { scoreEvaluation, unflip, averageScore, PASS_THRESHOLD } from "@/lib/evaluation-scoring";

const ref = { expected_preference: "b", acceptable_alternatives: [], expected_issues: ["accuracy", "reasoning"] };

describe("evaluation scoring", () => {
  it("gives 100 for correct preference, all issues and an explanation", () => {
    expect(scoreEvaluation(ref, "b", ["accuracy", "reasoning"], "Response A makes a factual error.").score).toBe(100);
  });
  it("weights preference at 50%", () => {
    expect(scoreEvaluation(ref, "a", ["accuracy", "reasoning"], "Response A makes a factual error.").score).toBe(50);
  });
  it("weights rubric issues at 40% and explanation at 10%", () => {
    expect(scoreEvaluation(ref, "b", ["accuracy"], "short").score).toBe(70);
  });
  it("lists missed dimensions", () => {
    expect(scoreEvaluation(ref, "b", ["accuracy"], "").missed).toEqual(["reasoning"]);
  });
  it("maps swapped display order back", () => {
    expect(unflip("a", true)).toBe("b");
    expect(unflip("both_flawed", true)).toBe("both_flawed");
  });
  it("passes the checkpoint at 80%", () => {
    expect(PASS_THRESHOLD).toBe(80);
    expect(averageScore([100, 70, 80, 90, 60])).toBe(80);
  });
});

import { qualificationFeedback, pickQualificationTasks } from "@/lib/evaluation-scoring";
describe("qualification privacy rules", () => {
  it("feedback contains only skill areas and recommendations", () => {
    const fb = qualificationFeedback([{ expected: ["accuracy", "reasoning"], picked: ["accuracy"] }]);
    expect(Object.keys(fb).sort()).toEqual(["recommendations", "skills"]);
    expect(fb.recommendations.some((r) => r.includes("Reasoning"))).toBe(true);
    expect(fb.recommendations.some((r) => r.includes("Accuracy"))).toBe(false);
  });
  it("retakes prefer unseen tasks", () => {
    const ids = pickQualificationTasks(["a", "b", "c", "d"], new Set(["a", "b"]), 2);
    expect(ids.sort()).toEqual(["c", "d"]);
  });
});
