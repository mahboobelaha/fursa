import { describe, expect, it } from "vitest";
import { computeProgress } from "@/lib/training-progress";

const modules = [1, 2, 3, 4, 5, 6].map((n) => ({
  id: `m${n}`, position: n, is_available: n === 1,
  lessons: n === 1 ? [1, 2, 3, 4].map((p) => ({ id: `l${p}`, position: p })) : [{ id: `x${n}`, position: 1 }],
}));

describe("training progress", () => {
  it("starts at 0% with lesson 1 next", () => {
    const p = computeProgress(modules, new Set());
    expect(p.overall).toBe(0);
    expect(p.nextLessonId).toBe("l1");
    expect(p.modulesRemaining).toBe(6);
  });
  it("tracks module and overall progress", () => {
    const p = computeProgress(modules, new Set(["l1", "l2"]));
    expect(p.perModule[0]?.pct).toBe(50);
    expect(p.overall).toBe(8);
    expect(p.nextLessonId).toBe("l3");
  });
  it("never points to a lesson in a locked module", () => {
    const p = computeProgress(modules, new Set(["l1", "l2", "l3", "l4"]));
    expect(p.modulesCompleted).toBe(1);
    expect(p.nextLessonId).toBeNull();
  });
});
