import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { checkRequirements, type AssignmentStatus } from "./opportunity-requirements";
import { MIN_EXPLANATION } from "./evaluation-scoring";

const PREFS = ["a", "b", "similar", "both_flawed"];
const OPP_COLS = "id, slug, title, description, required_credential_slug, requires_verification, required_region, required_language, required_skills, evaluation_criteria, task_count, estimated_time, payment_sats, status";
type Ctx = { supabase: any; userId: string };

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}
async function requireRole(c: Ctx, role: "worker" | "admin") {
  const { data } = await c.supabase.rpc("has_role", { _user_id: c.userId, _role: role });
  if (!data) throw new Error("Forbidden");
}
async function workerFacts(c: Ctx) {
  const sb = await admin();
  const [{ data: p }, { data: v }, { data: creds }] = await Promise.all([
    c.supabase.from("worker_profiles").select("first_name, professional_display_name, country, preferred_language, other_languages, experience_areas, experience_description, skills, field_of_study, education_level").eq("user_id", c.userId).maybeSingle(),
    sb.from("worker_verifications").select("verification_status, organization_name, verified_at").eq("worker_id", c.userId).maybeSingle(),
    c.supabase.from("worker_credentials").select("id, credential_slug, title, score, issued_at").eq("worker_id", c.userId),
  ]);
  return { profile: p, verification: v, credentials: creds ?? [] };
}
function factsInput(f: Awaited<ReturnType<typeof workerFacts>>) {
  return {
    credentials: f.credentials.map((c: any) => c.credential_slug),
    verified: f.verification?.verification_status === "verified",
    country: f.profile?.country ?? "",
    languages: f.profile ? [f.profile.preferred_language, ...(f.profile.other_languages ?? [])] : [],
  };
}

/** Skill Passport — the worker's own professional profile and credentials. */
export const getPassport = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const f = await workerFacts(context);
    const p = f.profile;
    return {
      name: p ? (p.professional_display_name?.trim() || p.first_name) : "",
      verified: f.verification?.verification_status === "verified",
      organization: f.verification?.organization_name ?? "Digital Citizen Fund",
      credentials: f.credentials.map((c: any) => ({ id: c.id as string, slug: c.credential_slug as string, title: c.title as string, score: c.score as number, issuedAt: c.issued_at as string })),
      background: p ? { areas: p.experience_areas as string[], description: (p.experience_description ?? "") as string, education: `${p.education_level} · ${p.field_of_study}` } : null,
      languages: p ? [p.preferred_language, ...(p.other_languages ?? [])] as string[] : [],
      region: p?.country ?? "",
      skills: (p?.skills ?? []) as string[],
    };
  });

export const listOpportunities = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const f = await workerFacts(context);
    const input = factsInput(f);
    const { data: opps } = await context.supabase.from("opportunities").select(OPP_COLS).eq("status", "open").order("created_at");
    const { data: assigns } = await context.supabase.from("project_assignments").select("id, opportunity_id, status").eq("worker_id", context.userId);
    return (opps ?? []).map((o: any) => ({ ...o, check: checkRequirements(o, input), assignment: (assigns ?? []).find((a: any) => a.opportunity_id === o.id) ?? null }));
  });

export const getOpportunity = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { slug: string }) => ({ slug: String(d.slug) }))
  .handler(async ({ data, context }) => {
    const { data: o } = await context.supabase.from("opportunities").select(OPP_COLS).eq("slug", data.slug).maybeSingle();
    if (!o) throw new Error("Opportunity not found");
    const f = await workerFacts(context);
    const { data: a } = await context.supabase.from("project_assignments").select("id, status").eq("worker_id", context.userId).eq("opportunity_id", o.id).maybeSingle();
    return { ...o, check: checkRequirements(o, factsInput(f)), assignment: a ?? null };
  });

export const acceptProject = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { opportunityId: string }) => ({ opportunityId: String(d.opportunityId) }))
  .handler(async ({ data, context }) => {
    await requireRole(context, "worker");
    const { data: o } = await context.supabase.from("opportunities").select(OPP_COLS).eq("id", data.opportunityId).eq("status", "open").maybeSingle();
    if (!o) throw new Error("This project is not open.");
    const check = checkRequirements(o, factsInput(await workerFacts(context)));
    if (!check.qualifies) throw new Error("You do not yet meet all requirements for this project.");
    const sb = await admin();
    const { data: existing } = await sb.from("project_assignments").select("id").eq("worker_id", context.userId).eq("opportunity_id", o.id).maybeSingle();
    if (existing) return { assignmentId: existing.id as string };
    const { data: row, error } = await sb.from("project_assignments").insert({ worker_id: context.userId, opportunity_id: o.id, status: "accepted" }).select("id").single();
    if (error) throw new Error("Could not accept project.");
    return { assignmentId: row.id as string };
  });

export const getAssignment = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => ({ id: String(d.id) }))
  .handler(async ({ data, context }) => {
    const sb = context.supabase;
    const { data: a } = await sb.from("project_assignments").select("id, status, accepted_at, submitted_at, opportunity_id").eq("id", data.id).eq("worker_id", context.userId).maybeSingle();
    if (!a) throw new Error("Assignment not found");
    const [{ data: o }, { data: tasks }, { data: resp }] = await Promise.all([
      sb.from("opportunities").select("title, payment_sats, task_count").eq("id", a.opportunity_id).single(),
      sb.from("production_tasks").select("id, position, title, instructions, context_passage, user_prompt, response_a, response_b, rubric_dimensions, difficulty").eq("opportunity_id", a.opportunity_id).eq("active", true).order("position"),
      sb.from("project_task_responses").select("task_id").eq("assignment_id", a.id),
    ]);
    const done = new Set((resp ?? []).map((r: any) => r.task_id));
    return { ...a, status: a.status as AssignmentStatus, opportunity: o, tasks: (tasks ?? []).map((t: any) => ({ ...t, done: done.has(t.id) })) };
  });

async function ownAssignment(c: Ctx, id: string) {
  await requireRole(c, "worker");
  const { data: a } = await c.supabase.from("project_assignments").select("id, status, opportunity_id").eq("id", id).eq("worker_id", c.userId).maybeSingle();
  if (!a) throw new Error("Assignment not found");
  if (a.status !== "accepted" && a.status !== "in_progress") throw new Error("This work has already been submitted.");
  return a;
}

export const submitTaskResponse = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { assignmentId: string; taskId: string; choice: string; dimensions: string[]; explanation: string }) => {
    if (!PREFS.includes(d.choice)) throw new Error("Choose which response is better.");
    const explanation = String(d.explanation ?? "").slice(0, 2000);
    if (explanation.trim().length < MIN_EXPLANATION) throw new Error(`Explain your decision in at least ${MIN_EXPLANATION} characters.`);
    return { assignmentId: String(d.assignmentId), taskId: String(d.taskId), choice: d.choice, dimensions: (Array.isArray(d.dimensions) ? d.dimensions : []).map(String).slice(0, 6), explanation };
  })
  .handler(async ({ data, context }) => {
    const a = await ownAssignment(context, data.assignmentId);
    const sb = await admin();
    const { data: t } = await sb.from("production_tasks").select("id").eq("id", data.taskId).eq("opportunity_id", a.opportunity_id).maybeSingle();
    if (!t) throw new Error("Task not found");
    const { error } = await sb.from("project_task_responses").insert({ assignment_id: a.id, task_id: t.id, worker_id: context.userId, selected_preference: data.choice, selected_dimensions: data.dimensions, written_reason: data.explanation });
    if (error) throw new Error(error.code === "23505" ? "This task was already submitted." : "Could not save your response.");
    if (a.status === "accepted") await sb.from("project_assignments").update({ status: "in_progress" }).eq("id", a.id);
    return { ok: true };
  });

export const submitAssignment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { assignmentId: string }) => ({ assignmentId: String(d.assignmentId) }))
  .handler(async ({ data, context }) => {
    const a = await ownAssignment(context, data.assignmentId);
    const sb = await admin();
    const [{ count: total }, { count: done }] = await Promise.all([
      sb.from("production_tasks").select("id", { count: "exact", head: true }).eq("opportunity_id", a.opportunity_id).eq("active", true),
      sb.from("project_task_responses").select("id", { count: "exact", head: true }).eq("assignment_id", a.id),
    ]);
    if (!total || (done ?? 0) < total) throw new Error("Complete every task before submitting.");
    await sb.from("project_assignments").update({ status: "submitted", submitted_at: new Date().toISOString() }).eq("id", a.id);
    return { ok: true };
  });

export const listMyWork = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const sb = context.supabase;
    const { data: as } = await sb.from("project_assignments").select("id, status, accepted_at, submitted_at, approved_at, opportunity_id").eq("worker_id", context.userId).order("accepted_at", { ascending: false });
    const ids = (as ?? []).map((a: any) => a.opportunity_id);
    const { data: opps } = ids.length ? await sb.from("opportunities").select("id, title, payment_sats").in("id", ids) : { data: [] };
    const { data: tasks } = ids.length ? await sb.from("production_tasks").select("id, opportunity_id").in("opportunity_id", ids).eq("active", true) : { data: [] };
    const { data: resp } = await sb.from("project_task_responses").select("assignment_id").eq("worker_id", context.userId);
    return (as ?? []).map((a: any) => {
      const o = (opps ?? []).find((x: any) => x.id === a.opportunity_id);
      return { id: a.id as string, status: a.status as AssignmentStatus, title: o?.title ?? "Project", payment: o?.payment_sats ?? 0, submittedAt: a.submitted_at as string | null,
        total: (tasks ?? []).filter((t: any) => t.opportunity_id === a.opportunity_id).length, done: (resp ?? []).filter((r: any) => r.assignment_id === a.id).length };
    });
  });

/** Admin-only view of submitted work for testing before the employer review interface exists. */
export const listSubmissionsAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireRole(context, "admin");
    const sb = await admin();
    const { data: as } = await sb.from("project_assignments").select("id, status, worker_id, accepted_at, submitted_at, opportunities(title, payment_sats), worker_profiles(first_name, professional_display_name)").order("accepted_at", { ascending: false });
    const { data: resp } = await sb.from("project_task_responses").select("assignment_id, selected_preference, selected_dimensions, written_reason, submitted_at, production_tasks(position, title)");
    return (as ?? []).map((a: any) => ({
      id: a.id as string, status: a.status as AssignmentStatus, submittedAt: a.submitted_at as string | null,
      project: a.opportunities?.title ?? "", payment: a.opportunities?.payment_sats ?? 0,
      worker: a.worker_profiles?.professional_display_name?.trim() || a.worker_profiles?.first_name || "Worker",
      responses: (resp ?? []).filter((r: any) => r.assignment_id === a.id).map((r: any) => ({ position: r.production_tasks?.position ?? 0, title: r.production_tasks?.title ?? "", preference: r.selected_preference as string, dimensions: r.selected_dimensions as string[], reason: r.written_reason as string })).sort((x: any, y: any) => x.position - y.position),
    }));
  });
