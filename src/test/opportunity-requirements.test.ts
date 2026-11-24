import { describe, expect, it } from "vitest";
import { checkRequirements, workBucket } from "@/lib/opportunity-requirements";

const opp = { required_credential_slug: "ai-evaluation-specialist", requires_verification: true, required_region: "Afghanistan", required_language: "English" };
const ok = { credentials: ["ai-evaluation-specialist"], verified: true, country: "Afghanistan", languages: ["Dari", "English"] };

describe("opportunity requirements", () => {
  it("qualifies when all 4 are met", () => {
    const r = checkRequirements(opp, ok);
    expect(r.met).toBe(4); expect(r.total).toBe(4); expect(r.qualifies).toBe(true);
  });
  it("is locked without the credential", () => {
    const r = checkRequirements(opp, { ...ok, credentials: [] });
    expect(r.qualifies).toBe(false); expect(r.met).toBe(3);
  });
  it("requires verification", () => expect(checkRequirements(opp, { ...ok, verified: false }).qualifies).toBe(false));
  it("requires Afghanistan region", () => expect(checkRequirements(opp, { ...ok, country: "Iran" }).qualifies).toBe(false));
  it("requires English", () => expect(checkRequirements(opp, { ...ok, languages: ["Dari"] }).qualifies).toBe(false));
  it("buckets statuses into My Work sections", () => {
    expect(workBucket("in_progress")).toBe("active");
    expect(workBucket("submitted")).toBe("review");
    expect(workBucket("approved")).toBe("completed");
    expect(workBucket("paid")).toBe("completed");
  });
});
