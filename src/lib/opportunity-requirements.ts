export type RequirementInput = {
  credentials: string[];
  verified: boolean;
  country: string;
  languages: string[];
  skills?: string[];
};
export type OpportunityRules = {
  required_credential_slug: string | null;
  requires_verification: boolean;
  required_region: string | null;
  required_language: string | null;
  required_skills?: string[];
};
export type Requirement = { key: string; label: string; met: boolean };

const CREDENTIAL_LABELS: Record<string, string> = { "ai-evaluation-specialist": "Fursa Certified — AI Evaluation Specialist", "ai-evaluation-specialist-demo": "AI Evaluation Specialist — Demo Credential", "ai-essentials-demo": "AI Essentials — Demo Completion Badge" };

/** Exact, explainable requirement checks — no percentage matching. */
export function checkRequirements(o: OpportunityRules, w: RequirementInput): { requirements: Requirement[]; met: number; total: number; qualifies: boolean } {
  const reqs: Requirement[] = [];
  if (o.required_credential_slug) reqs.push({ key: "credential", label: CREDENTIAL_LABELS[o.required_credential_slug] ?? o.required_credential_slug, met: w.credentials.includes(o.required_credential_slug) });
  if (o.requires_verification) reqs.push({ key: "verified", label: "Verified Worker", met: w.verified });
  if (o.required_region) reqs.push({ key: "region", label: `${o.required_region} Regional Expertise`, met: w.country.trim().toLowerCase() === o.required_region.toLowerCase() });
  if (o.required_language) {
    const lang = o.required_language.toLowerCase();
    reqs.push({ key: "language", label: `${o.required_language} proficiency`, met: w.languages.some((l) => l.trim().toLowerCase() === lang) });
  }
  for (const skill of o.required_skills ?? []) {
    reqs.push({ key: `skill:${skill}`, label: skill, met: (w.skills ?? []).some(s => s.trim().toLowerCase() === skill.trim().toLowerCase()) });
  }
  const met = reqs.filter((r) => r.met).length;
  return { requirements: reqs, met, total: reqs.length, qualifies: met === reqs.length };
}

export const ASSIGNMENT_STATUSES = ["accepted", "in_progress", "submitted", "revision_requested", "approved", "paid"] as const;
export type AssignmentStatus = (typeof ASSIGNMENT_STATUSES)[number];
export const ASSIGNMENT_LABEL: Record<AssignmentStatus, string> = { accepted: "Accepted", in_progress: "In Progress", submitted: "Submitted for Review", revision_requested: "Revision Requested", approved: "Approved ✓", paid: "Paid" };
export function workBucket(s: AssignmentStatus): "active" | "review" | "completed" {
  return s === "accepted" || s === "in_progress" || s === "revision_requested" ? "active" : s === "submitted" ? "review" : "completed";
}
/** Statuses in which the worker may still edit task responses. */
export function workerCanEdit(s: AssignmentStatus): boolean {
  return s === "accepted" || s === "in_progress" || s === "revision_requested";
}
/** Only a submitted assignment can be reviewed by an employer. */
export function canReview(s: AssignmentStatus): boolean {
  return s === "submitted";
}
export const PAYMENT_STATUSES = ["not_ready", "ready", "processing", "paid", "failed"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];
export const PAYMENT_LABEL: Record<PaymentStatus, string> = { not_ready: "Not ready", ready: "Ready for Payment", processing: "Processing", paid: "Paid", failed: "Failed" };
export const QUALITY_RATINGS = ["excellent", "good", "needs_revision", "reject"] as const;
export type QualityRating = (typeof QUALITY_RATINGS)[number];
export const QUALITY_LABEL: Record<QualityRating, string> = { excellent: "Excellent", good: "Good", needs_revision: "Needs Revision", reject: "Reject" };
