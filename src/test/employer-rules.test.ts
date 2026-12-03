import { describe, expect, it } from "vitest";
import {
  projectSchema,
  organizationSchema,
  requireApprovedOrganization,
  assertPublishable,
  assertPaymentRequest,
  professionalWorker,
  type ProjectInput,
} from "@/lib/employer-rules";
import { checkRequirements } from "@/lib/opportunity-requirements";
const project: ProjectInput = {
  id: null,
  title: "Model evaluation",
  description: "Review helpful AI responses",
  work_category: "AI evaluation",
  required_credential_slug: "ai-evaluation-specialist",
  required_skills: ["Critical thinking"],
  required_language: "English",
  assignment_capacity: 2,
  task_instructions: "Compare each response and explain your judgment.",
  payment_sats: 50000,
  estimated_time: "1–2 hours",
  submission_deadline: "2026-12-10T12:00:00Z",
  is_demo: false,
  tasks: [
    {
      title: "Reminder",
      user_prompt: "Write a reminder",
      response_a: "Remember our meeting",
      response_b: "See you soon",
    },
  ],
};
describe("employer employment rules", () => {
  it("only DCF verified organizations can publish or engage workers", () => {
    for (const status of ["not_submitted", "pending", "needs_more_info", "rejected", null])
      expect(() => requireApprovedOrganization(status)).toThrow();
    expect(() => requireApprovedOrganization("verified")).not.toThrow();
  });
  it("supports a pending employer preparing a draft without a deadline", () =>
    expect(projectSchema.parse({ ...project, submission_deadline: "" }).title).toBe(
      "Model evaluation",
    ));
  it("requires a future deadline to publish", () => {
    expect(() => assertPublishable(project, Date.parse("2026-12-03T12:00:00Z"))).not.toThrow();
    expect(() => assertPublishable(project, Date.parse("2026-12-11T12:00:00Z"))).toThrow();
    expect(() => assertPublishable({ ...project, submission_deadline: "" })).toThrow();
  });
  it("does not allow demo credentials to qualify for production", () => {
    expect(
      projectSchema.safeParse({
        ...project,
        required_credential_slug: "ai-evaluation-specialist-demo",
      }).success,
    ).toBe(false);
    expect(
      projectSchema.safeParse({
        ...project,
        is_demo: true,
        required_credential_slug: "ai-evaluation-specialist-demo",
      }).success,
    ).toBe(true);
  });
  it("requires authored tasks and positive assignment capacity", () => {
    expect(projectSchema.safeParse({ ...project, tasks: [] }).success).toBe(false);
    expect(projectSchema.safeParse({ ...project, assignment_capacity: 0 }).success).toBe(false);
  });
  it("enforces required skills alongside credentials and language", () => {
    const rule = {
      required_credential_slug: "ai-evaluation-specialist",
      requires_verification: true,
      required_region: null,
      required_language: "English",
      required_skills: ["Critical thinking"],
    };
    const worker = {
      credentials: ["ai-evaluation-specialist"],
      verified: true,
      country: "Afghanistan",
      languages: ["English"],
      skills: [] as string[],
    };
    expect(checkRequirements(rule, worker).qualifies).toBe(false);
    expect(checkRequirements(rule, { ...worker, skills: ["critical thinking"] }).qualifies).toBe(
      true,
    );
  });
  it("never exports legal surnames, contact data, location, or Lightning addresses", () => {
    const privateProfile = {
      first_name: "Setara",
      professional_display_name: null,
      last_name: "Private",
      business_email: "private@example.com",
      city_region: "Private city",
      country: "Private country",
      lightning_address: "private@wallet.com",
      identity_document: "secret",
      skills: ["Research"],
      preferred_language: "English",
      other_languages: ["Dari"],
      weekly_hours: "10–20 hours/week",
    };
    expect(professionalWorker(privateProfile)).toEqual({
      name: "Setara",
      skills: ["Research"],
      languages: ["English", "Dari"],
      availability: "10–20 hours/week",
    });
  });
  it("keeps the agreed compensation exactly 50,000 sats", () => {
    expect(() => assertPaymentRequest("ready", "approved", 50000, 50000)).not.toThrow();
    expect(() => assertPaymentRequest("ready", "approved", 49999, 50000)).toThrow();
  });
  it("blocks payments before approval and duplicate processing or paid requests", () => {
    expect(() => assertPaymentRequest("ready", "submitted", 50000, 50000)).toThrow();
    expect(() => assertPaymentRequest("processing", "approved", 50000, 50000)).toThrow();
    expect(() => assertPaymentRequest("paid", "approved", 50000, 50000)).toThrow();
    expect(() => assertPaymentRequest("failed", "approved", 50000, 50000)).not.toThrow();
  });
  it("requires a complete organization and validates business email and website", () => {
    expect(
      organizationSchema.safeParse({
        organization_name: "DCF Partner",
        organization_type: "Company",
        website: "javascript:alert(1)",
        contact_person: "Team Lead",
        business_email: "invalid",
        country: "Canada",
        description: "An AI research team",
        work_types: ["AI evaluation"],
      }).success,
    ).toBe(false);
  });
});
