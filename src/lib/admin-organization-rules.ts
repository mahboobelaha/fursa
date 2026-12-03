import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";

type Tables = Database["public"]["Tables"];
export type AdminOrganization = Tables["employer_organizations"]["Row"] & {
  verification: Tables["employer_verifications"]["Row"] | null;
  publishedProjects: number;
  activeAssignments: number;
  activePaidProjects: number;
};
export type OrganizationProject = Pick<Tables["opportunities"]["Row"],
  "id" | "employer_id" | "title" | "status" | "is_demo" | "payment_sats" | "created_at" | "submission_deadline">;
export type OrganizationAssignment = Pick<Tables["project_assignments"]["Row"], "opportunity_id" | "status">;

export const organizationReviewSchema = z.object({
  employerId: z.uuid(),
  status: z.enum(["verified", "needs_more_info", "rejected", "suspended", "revoked"]),
  expectedStatus: z.enum(["pending", "verified", "needs_more_info", "rejected", "suspended", "revoked"]),
  feedback: z.string().trim().max(2000),
  internalNote: z.string().trim().max(4000).default(""),
}).refine((d) => d.status === "verified" || d.feedback.length >= 10, {
  message: "Provide feedback explaining the decision (at least 10 characters).",
  path: ["feedback"],
}).refine((d) => d.status !== d.expectedStatus &&
  (d.status !== "suspended" || d.expectedStatus === "verified") &&
  (d.status !== "revoked" || ["verified", "suspended"].includes(d.expectedStatus)), {
  message: "This decision is not available for the current organization status.",
  path: ["status"],
});
export type OrganizationDecision = z.infer<typeof organizationReviewSchema>["status"];
export const privateNoteSchema = z.object({ employerId: z.uuid(), note: z.string().trim().min(1).max(4000) });
export function organizationCounts(projects: OrganizationProject[], assignments: OrganizationAssignment[]) {
  const ids = new Set(projects.map((p) => p.id));
  return {
    publishedProjects: projects.filter((p) => p.status !== "draft").length,
    activePaidProjects: projects.filter((p) => p.status === "open" && !p.is_demo && p.payment_sats > 0).length,
    activeAssignments: assignments.filter((a) => ids.has(a.opportunity_id) &&
      ["accepted", "in_progress", "submitted", "revision_requested", "approved"].includes(a.status)).length,
  };
}
export function organizationSummary(organizations: AdminOrganization[]) {
  return {
    registered: organizations.length,
    pending: organizations.filter((o) => o.verification?.verification_status === "pending").length,
    verified: organizations.filter((o) => o.verification?.verification_status === "verified").length,
    activePaidProjects: organizations.reduce((sum, o) => sum + o.activePaidProjects, 0),
  };
}
export function organizationWebsite(value: string) {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url.href : null;
  } catch { return null; }
}