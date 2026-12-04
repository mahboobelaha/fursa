import { describe, expect, it } from "vitest";
import { shuffledOrder } from "@/lib/shuffle";

describe("shuffledOrder", () => {
  it("returns every position exactly once", () => {
    for (let n = 0; n < 6; n++)
      expect([...shuffledOrder(n)].sort()).toEqual(Array.from({ length: n }, (_, i) => i));
  });
  it("does not keep the stored order every time", () => {
    const seen = new Set(Array.from({ length: 200 }, () => shuffledOrder(3).join("")));
    expect(seen.size).toBeGreaterThan(1);
  });
});
