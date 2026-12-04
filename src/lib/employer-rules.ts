import { z } from "zod";
import { employerDisplayName } from "./worker-options";

export const ORGANIZATION_STATUS = {
  not_submitted: "Not submitted",
  pending: "Pending DCF review",
  verified: "Verified by Digital Citizen Fund",
  needs_more_info: "More information required",
  rejected: "Rejected",
  suspended: "Suspended",
  revoked: "Verification revoked",
} as const;
export type OrganizationStatus = keyof typeof ORGANIZATION_STATUS;
export const organizationSchema = z.object({
  organization_name: z.string().trim().min(2).max(160),
  organization_type: z.string().trim().min(2).max(100),
  website: z.union([
    z.literal(""),
    z.url().refine((v) => /^https?:\/\//.test(v), "Use an http or https website."),
  ]),
  contact_person: z.string().trim().min(2).max(160),
  business_email: z.email().max(200),
  country: z.string().trim().min(2).max(100),
  description: z.string().trim().min(10).max(2000),
  work_types: z.array(z.string().trim().min(1).max(100)).min(1).max(20),
});
export const organizationDraftSchema = z.object({
  organization_name: z.string().trim().max(160).default(""),
  organization_type: z.string().trim().max(100).default(""),
  website: z
    .string()
    .trim()
    .max(300)
    .default("")
    .refine((v) => !v || !/^javascript:/i.test(v), "Enter a valid website."),
  contact_person: z.string().trim().max(160).default(""),
  business_email: z
    .string()
    .trim()
    .max(200)
    .default("")
    .refine((v) => !v || z.email().safeParse(v).success, "Enter a valid business email address."),
  country: z.string().trim().max(100).default(""),
  description: z.string().trim().max(2000).default(""),
  work_types: z.array(z.string().trim().min(1).max(100)).max(20).default([]),
});
export const projectSchema = z
  .object({
    id: z.uuid().nullable(),
    title: z.string().trim().min(3).max(160),
    description: z.string().trim().min(10).max(5000),
    work_category: z.string().trim().min(2).max(100),
    required_credential_slug: z.string().max(150),
    required_skills: z.array(z.string().trim().min(1).max(100)).max(30),
    required_language: z.string().max(100),
    assignment_capacity: z.number().int().min(1).max(10000),
    task_instructions: z.string().trim().min(10).max(5000),
    payment_sats: z.number().int().min(1).max(100000000),
    estimated_time: z.string().trim().min(2).max(100),
    submission_deadline: z
      .string()
      .refine((v) => !v || Number.isFinite(Date.parse(v)), "Enter a valid deadline."),
    is_demo: z.boolean(),
    tasks: z
      .array(
        z.object({
          title: z.string().trim().min(2).max(160),
          user_prompt: z.string().trim().min(3).max(10000),
          response_a: z.string().trim().min(1).max(10000),
          response_b: z.string().trim().min(1).max(10000),
        }),
      )
      .min(1)
      .max(50),
  })
  .refine((p) => p.is_demo || !p.required_credential_slug.endsWith("-demo"), {
    message: "Demo awards cannot qualify workers for production projects.",
    path: ["required_credential_slug"],
  });
export type ProjectInput = z.infer<typeof projectSchema>;
export function requireApprovedOrganization(status: string | null | undefined) {
  if (status !== "verified")
    throw new Error("DCF organization approval is required to publish projects or engage workers.");
}
export function assertPublishable(p: ProjectInput, now = Date.now()) {
  if (!p.submission_deadline || Date.parse(p.submission_deadline) <= now)
    throw new Error("Choose a future submission deadline before publishing.");
  projectSchema.parse(p);
}
export function assertPaymentRequest(
  status: string,
  assignmentStatus: string,
  amount: number,
  agreed: number,
) {
  if (assignmentStatus !== "approved") throw new Error("Work must be approved before payment.");
  if (status !== "ready" && status !== "failed")
    throw new Error("Payment is already processing or completed.");
  if (amount !== agreed || amount <= 0)
    throw new Error("Payment must match the agreed project compensation.");
}
export type ProfessionalWorkerInput = {
  first_name: string;
  professional_display_name: string | null;
  skills: string[];
  preferred_language: string;
  other_languages: string[];
  weekly_hours: string;
};
/** Deliberate allow-list; even unexpected private fields never pass through. */
export function professionalWorker(p: ProfessionalWorkerInput) {
  return {
    name: employerDisplayName(p),
    skills: p.skills,
    languages: [p.preferred_language, ...p.other_languages],
    availability: p.weekly_hours,
  };
}
