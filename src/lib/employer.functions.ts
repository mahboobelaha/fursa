import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  organizationDraftSchema,
  projectSchema,
  assertPublishable,
  type ProjectInput,
} from "./employer-rules";
import { checkRequirements } from "./opportunity-requirements";
import { organizationCounts, organizationReviewSchema, type AdminOrganization, type OrganizationProject, type OrganizationAssignment } from "./admin-organization-rules";

export const getOrganization = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { employerAccess } = await import("./employer-access.server");
    await employerAccess(context);
    const [org, verification] = await Promise.all([
      context.supabase
        .from("employer_organizations")
        .select("*")
        .eq("employer_id", context.userId)
        .maybeSingle(),
      context.supabase
        .from("employer_verifications")
        .select("verification_status,feedback,submitted_at,verified_at")
        .eq("employer_id", context.userId)
        .maybeSingle(),
    ]);
    if (org.error || verification.error) throw new Error("Could not load your organization.");
    return { organization: org.data, verification: verification.data };
  });
export const saveOrganization = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => organizationDraftSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { employerAccess } = await import("./employer-access.server");
    const db = await employerAccess(context);
    const { data: v, error: readError } = await db
      .from("employer_verifications")
      .select("verification_status")
      .eq("employer_id", context.userId)
      .maybeSingle();
    if (readError) throw new Error("Could not check organization status.");
    if (v?.verification_status === "verified" || v?.verification_status === "pending")
      throw new Error("Organization details cannot change while verified or awaiting review.");
    const { error } = await db.rpc("save_employer_organization", {
      _employer: context.userId,
      _profile: data,
    });
    if (error) throw new Error("Could not save your organization.");
    return { ok: true };
  });
export const submitOrganization = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { employerAccess } = await import("./employer-access.server");
    const db = await employerAccess(context);
    const { data: org } = await db
      .from("employer_organizations")
      .select("*")
      .eq("employer_id", context.userId)
      .maybeSingle();
    if (!org) throw new Error("Save your organization profile first.");
    organizationDraftSchema.parse(org);
    const { error } = await db.rpc("submit_employer_verification", { _employer: context.userId });
    if (error) throw new Error("Could not submit organization verification.");
    return { ok: true };
  });
export const listOrganizationsAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: role } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!role) throw new Error("Admin access required.");
    const { readAll } = await import("./employer-access.server");
    const [orgs, vs, projects, assignments] = await Promise.all([
      readAll(context.supabase, "employer_organizations", "*"),
      readAll(context.supabase, "employer_verifications", "*"),
      readAll(context.supabase, "opportunities", "id,employer_id,title,status,is_demo,payment_sats,created_at,submission_deadline"),
      readAll(context.supabase, "project_assignments", "opportunity_id,status"),
    ]);
    return orgs.map((org): AdminOrganization => ({
      ...org,
      verification: vs.find((v) => v.employer_id === org.employer_id) ?? null,
      ...organizationCounts(projects.filter((p) => p.employer_id === org.employer_id) as OrganizationProject[], assignments as OrganizationAssignment[]),
    }));
  });
export const reviewOrganization = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => organizationReviewSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { data: role } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!role) throw new Error("Admin access required.");
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { error } = await db.rpc("admin_review_organization", {
      _admin: context.userId,
      _employer: data.employerId,
      _status: data.status,
      _feedback: data.feedback,
      _internal_note: data.internalNote,
      _expected_status: data.expectedStatus,
    });
    if (error) throw new Error("Could not save the decision. The organization status may have changed; reload and try again.");
    return { ok: true };
  });
export const listEmployerProjects = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { employerAccess, readAll } = await import("./employer-access.server");
    const db = await employerAccess(context);
    const projects = await readAll(context.supabase, "opportunities", "*", (q) =>
      q.eq("employer_id", context.userId).order("created_at", { ascending: false }),
    );
    const assignments = projects.length
      ? await readAll(db, "project_assignments", "id,opportunity_id,status", (q) =>
          q.in(
            "opportunity_id",
            projects.map((p) => p.id),
          ),
        )
      : [];
    return projects.map((p) => ({
      ...p,
      participants: assignments.filter((a) => a.opportunity_id === p.id).length,
    }));
  });
export const getEmployerProject = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => ({ id: String(d.id) }))
  .handler(async ({ data, context }) => {
    const { employerAccess, safeWorkers, readAll } = await import("./employer-access.server");
    const db = await employerAccess(context);
    const { data: p, error } = await context.supabase
      .from("opportunities")
      .select("*")
      .eq("id", data.id)
      .eq("employer_id", context.userId)
      .maybeSingle();
    if (error || !p) throw new Error("Project not found.");
    const tasks = await readAll(
      db,
      "production_tasks",
      "id,title,user_prompt,response_a,response_b,position",
      (q) => q.eq("opportunity_id", p.id).order("position"),
    );
    const { data: verification } = await context.supabase
      .from("employer_verifications")
      .select("verification_status")
      .eq("employer_id", context.userId)
      .maybeSingle();
    const assignments =
      verification?.verification_status === "verified"
        ? await readAll(db, "project_assignments", "id,worker_id,status,submitted_at", (q) =>
            q.eq("opportunity_id", p.id),
          )
        : [];
    const workers = await safeWorkers(db, [
      ...new Set(assignments.map((a) => a.worker_id as string)),
    ]);
    return {
      ...p,
      tasks,
      assignments: assignments.map((a) => ({
        id: a.id,
        status: a.status,
        submittedAt: a.submitted_at,
        worker: workers.get(a.worker_id)?.name ?? "Worker",
      })),
    };
  });
export const saveEmployerProject = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: ProjectInput) => projectSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { employerAccess } = await import("./employer-access.server");
    const db = await employerAccess(context);
    const { tasks, id, ...project } = data;
    const { data: pid, error } = await db.rpc("save_employer_project", {
      _employer: context.userId,
      _id: id ?? "00000000-0000-0000-0000-000000000000",
      _project: project,
      _tasks: tasks,
    });
    if (error || !pid)
      throw new Error(
        "Could not save this draft. Only your own unpublished projects can be edited.",
      );
    return { id: pid };
  });
export const publishEmployerProject = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => ({ id: String(d.id) }))
  .handler(async ({ data, context }) => {
    const { employerAccess } = await import("./employer-access.server");
    const db = await employerAccess(context, true);
    const { data: p } = await db
      .from("opportunities")
      .select("*")
      .eq("id", data.id)
      .eq("employer_id", context.userId)
      .single();
    const { data: tasks } = await db
      .from("production_tasks")
      .select("title,user_prompt,response_a,response_b")
      .eq("opportunity_id", data.id)
      .order("position");
    if (!p || !tasks) throw new Error("Draft not found.");
    assertPublishable(
      projectSchema.parse({
        ...p,
        required_credential_slug: p.required_credential_slug ?? "",
        required_language: p.required_language ?? "",
        submission_deadline: p.submission_deadline ?? "",
        tasks,
      }),
    );
    const { error } = await db.rpc("publish_employer_project", {
      _employer: context.userId,
      _id: data.id,
    });
    if (error)
      throw new Error(
        "Could not publish this project. Check organization approval and the submission deadline.",
      );
    return { ok: true };
  });
export const discoverTalent = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { projectId: string }) => ({ projectId: String(d.projectId) }))
  .handler(async ({ data, context }) => {
    const { employerAccess, safeWorkers, readAll } = await import("./employer-access.server");
    const db = await employerAccess(context, true);
    const { data: p } = await db
      .from("opportunities")
      .select("*")
      .eq("id", data.projectId)
      .eq("employer_id", context.userId)
      .maybeSingle();
    if (!p) throw new Error("Choose one of your projects.");
    const profiles = await readAll(
      db,
      "worker_profiles",
      "user_id,country,skills,preferred_language,other_languages",
      (q) => q.eq("onboarding_completed", true).order("user_id"),
    );
    const workers = await safeWorkers(
      db,
      profiles.map((p) => p.user_id),
    );
    return profiles.flatMap((profile) => {
      const w = workers.get(profile.user_id);
      if (!w) return [];
      const credentials = w.credentials.filter((c: any) => p.is_demo || !c.isDemo);
      const check = checkRequirements(p, {
        credentials: credentials.map((c: any) => c.slug),
        verified: w.verified,
        country: profile.country,
        languages: w.languages,
        skills: w.skills,
      });
      return check.qualifies
        ? [
            {
              ...w,
              credentials: credentials.filter(
                (c: any) => !p.required_credential_slug || c.slug === p.required_credential_slug,
              ),
            },
          ]
        : [];
    });
  });
