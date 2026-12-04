import { describe, expect, it } from "vitest";
import { normalizeLightningAddress } from "@/lib/lightning";
import { canReview, workBucket, workerCanEdit } from "@/lib/opportunity-requirements";

describe("lightning address, HBA, and BOLT 12 offers", () => {
  it("accepts HBA / Lightning address", () => {
    expect(normalizeLightningAddress(" Setara@Example.com ")).toBe("setara@example.com");
    expect(normalizeLightningAddress("₿example@lexe.app")).toBe("example@lexe.app");
  });
  it("accepts BOLT 12 offers", () => {
    const offer = "lno1qgsqvgnwgcg35z6ee2h3yczraddm72xrfua9uve2rlrm9deu7xyfzrcgqgn3qz";
    expect(normalizeLightningAddress(offer.toUpperCase())).toBe(offer);
  });
  it("rejects malformed values", () => {
    expect(normalizeLightningAddress("setara")).toBeNull();
    expect(normalizeLightningAddress("setara@example")).toBeNull();
    expect(normalizeLightningAddress("a b@example.com")).toBeNull();
    expect(normalizeLightningAddress("lno1short")).toBeNull();
    expect(normalizeLightningAddress("lno1invalid_chars_12345678901234567890")).toBeNull();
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
