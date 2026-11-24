export type RequirementInput = {
  credentials: string[];
  verified: boolean;
  country: string;
  languages: string[];
};
export type OpportunityRules = {
  required_credential_slug: string | null;
  requires_verification: boolean;
  required_region: string | null;
  required_language: string | null;
};
export type Requirement = { key: string; label: string; met: boolean };

const CREDENTIAL_LABELS: Record<string, string> = { "ai-evaluation-specialist": "Fursa Certified — AI Evaluation Specialist" };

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
  const met = reqs.filter((r) => r.met).length;
  return { requirements: reqs, met, total: reqs.length, qualifies: met === reqs.length };
}

export const ASSIGNMENT_STATUSES = ["accepted", "in_progress", "submitted", "approved", "paid"] as const;
export type AssignmentStatus = (typeof ASSIGNMENT_STATUSES)[number];
export const ASSIGNMENT_LABEL: Record<AssignmentStatus, string> = { accepted: "Accepted", in_progress: "In Progress", submitted: "Submitted for Review", approved: "Approved", paid: "Paid" };
export function workBucket(s: AssignmentStatus): "active" | "review" | "completed" {
  return s === "accepted" || s === "in_progress" ? "active" : s === "submitted" ? "review" : "completed";
}
