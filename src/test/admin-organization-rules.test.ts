import { describe, expect, it } from "vitest";
import { organizationCounts, organizationReviewSchema, organizationWebsite, privateNoteSchema, type OrganizationProject } from "@/lib/admin-organization-rules";
import { requireApprovedOrganization } from "@/lib/employer-rules";

const review = { employerId: "11111111-1111-4111-8111-111111111111", status: "verified", expectedStatus: "pending", feedback: "", internalNote: "Private DCF checks" };
describe("DCF organization permissions and review", () => {
  it.each(["pending", "rejected", "needs_more_info", "suspended", "revoked"])("blocks publishing and engagement for %s", (status) => {
    expect(() => requireApprovedOrganization(status)).toThrow("DCF organization approval");
  });
  it("enables publishing and engagement only for verified organizations", () => {
    expect(() => requireApprovedOrganization("verified")).not.toThrow();
  });
  it("allows suspension only from verified status", () => {
    expect(organizationReviewSchema.safeParse({ ...review, status: "suspended", expectedStatus: "verified", feedback: "DCF compliance review" }).success).toBe(true);
    expect(organizationReviewSchema.safeParse({ ...review, status: "suspended", feedback: "DCF compliance review" }).success).toBe(false);
  });
  it("allows revocation from verified or suspended only", () => {
    for (const expectedStatus of ["verified", "suspended"]) expect(organizationReviewSchema.safeParse({ ...review, status: "revoked", expectedStatus, feedback: "DCF review completed" }).success).toBe(true);
    expect(organizationReviewSchema.safeParse({ ...review, status: "revoked", feedback: "DCF review completed" }).success).toBe(false);
  });
  it("requires organization-facing reasons for negative decisions separately from private notes", () => {
    expect(organizationReviewSchema.safeParse({ ...review, status: "rejected" }).success).toBe(false);
    expect(organizationReviewSchema.parse({ ...review, status: "rejected", feedback: "Please provide business registration details." }).internalNote).toBe("Private DCF checks");
  });
  it("allows restoring verification after suspension or revocation", () => {
    for (const expectedStatus of ["suspended", "revoked"]) expect(organizationReviewSchema.safeParse({ ...review, expectedStatus }).success).toBe(true);
  });
  it("rejects blank private notes", () => {
    expect(privateNoteSchema.safeParse({ employerId: review.employerId, note: "  " }).success).toBe(false);
  });
  it("counts published projects, active assignments and non-demo paid projects separately", () => {
    const project: OrganizationProject = { id: "project", employer_id: review.employerId, title: "Evaluation", status: "open", is_demo: false, payment_sats: 50000, created_at: "2026-12-03", submission_deadline: null };
    const counts = organizationCounts([project, { ...project, id: "draft", status: "draft" }, { ...project, id: "demo", is_demo: true }, { ...project, id: "closed", status: "closed" }], [
      { opportunity_id: "project", status: "accepted" }, { opportunity_id: "project", status: "approved" }, { opportunity_id: "project", status: "paid" }, { opportunity_id: "other", status: "accepted" },
    ]);
    expect(counts).toEqual({ publishedProjects: 3, activeAssignments: 2, activePaidProjects: 1 });
  });
  it("does not link unsafe organization websites", () => {
    expect(organizationWebsite("javascript:alert(1)")).toBeNull();
    expect(organizationWebsite("https://example.org")).toBe("https://example.org/");
  });
});