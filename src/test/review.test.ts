import { describe, expect, it } from "vitest";
import { normalizeLightningAddress } from "@/lib/lightning";
import { canReview, workBucket, workerCanEdit } from "@/lib/opportunity-requirements";

describe("lightning address", () => {
  it("accepts name@domain", () => expect(normalizeLightningAddress(" Setara@Example.com ")).toBe("setara@example.com"));
  it("rejects malformed values", () => {
    expect(normalizeLightningAddress("setara")).toBeNull();
    expect(normalizeLightningAddress("setara@example")).toBeNull();
    expect(normalizeLightningAddress("a b@example.com")).toBeNull();
  });
});
describe("review rules", () => {
  it("only submitted work can be reviewed", () => {
    expect(canReview("submitted")).toBe(true);
    expect(canReview("in_progress")).toBe(false);
    expect(canReview("approved")).toBe(false);
  });
  it("workers can edit after a revision request but not after approval", () => {
    expect(workerCanEdit("revision_requested")).toBe(true);
    expect(workerCanEdit("submitted")).toBe(false);
    expect(workerCanEdit("approved")).toBe(false);
  });
  it("revision requests appear as active work", () => expect(workBucket("revision_requested")).toBe("active"));
});
