import { describe, expect, it } from "vitest";
import { employerDisplayName, journeyStages, SKILLS } from "@/lib/worker-options";

it("omits ChatGPT / LLM tools from signup skills while retaining AI tools", () => {
  expect(SKILLS).not.toContain("ChatGPT / LLM tools");
  expect(SKILLS).toContain("AI tools");
});

describe("worker identity", () => {
  it("shows employers the first name only, with no codes", () => {
    expect(employerDisplayName({ first_name: "Setara", professional_display_name: null })).toBe("Setara");
  });
  it("uses a chosen alias when the worker sets one", () => {
    expect(employerDisplayName({ first_name: "Setara", professional_display_name: "S. Analyst" })).toBe("S. Analyst");
  });
});
describe("journey", () => {
  it("makes verification the next step after onboarding", () => {
    const s = journeyStages({ onboarding_completed: true });
    expect(s[0]?.status).toBe("completed");
    expect(s[1]?.status).toBe("next");
    expect(s.slice(3).every((x) => x.status === "locked")).toBe(true);
  });
});
