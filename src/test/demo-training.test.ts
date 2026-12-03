import { describe, it, expect } from "vitest";
import { gradeDemo, demoProgress } from "../lib/demo-training";
import { checkRequirements } from "../lib/opportunity-requirements";

describe("demo training rules", () => {
  it("requires both evaluation assessment answers to be correct", () => {
    expect(gradeDemo([0, 1], [0, 1])).toEqual({ score: 100, passed: true });
    expect(gradeDemo([0, 0], [0, 1])).toEqual({ score: 50, passed: false });
  });
  it("requires both essentials questions to be submitted", () => {
    expect(() => gradeDemo([1], [1, 1])).toThrow();
    expect(gradeDemo([1, 1], [1, 1]).passed).toBe(true);
  });
  it("demo credentials do not satisfy official qualifications", () => {
    expect(checkRequirements({ required_credential_slug: "ai-evaluation-specialist", requires_verification: true, required_region: null, required_language: null }, { credentials: ["ai-evaluation-specialist-demo"], verified: true, country: "", languages: [] }).qualifies).toBe(false);
  });
  it("requires DCF verification as well as the demo credential", () => {
    const opportunity = { required_credential_slug: "ai-evaluation-specialist-demo", requires_verification: true, required_region: null, required_language: null };
    const worker = { credentials: ["ai-evaluation-specialist-demo"], verified: false, country: "", languages: [] };
    expect(checkRequirements(opportunity, worker).qualifies).toBe(false);
    expect(checkRequirements(opportunity, { ...worker, verified: true }).qualifies).toBe(true);
  });
  it("tracks three completed stages separately from official progress", () => {
    expect(demoProgress(0)).toBe(0);
    expect(demoProgress(3)).toBe(100);
  });
});