import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { checkRequirements, workerCanEdit, type AssignmentStatus, type PaymentStatus } from "./opportunity-requirements";
import { normalizeLightningAddress } from "./lightning";
import { MIN_EXPLANATION } from "./evaluation-scoring";

const PREFS = ["a", "b", "similar", "both_flawed"];
const OPP_COLS = "id, slug, title, description, required_credential_slug, requires_verification, required_region, required_language, required_skills, evaluation_criteria, task_count, estimated_time, payment_sats, status, is_demo, employer_id, assignment_capacity, submission_deadline";
const OPEN_DEMO_SLUGS = new Set(["ai-evaluation-stage-demo"]);
type Ctx = { supabase: any; userId: string };

function checkForOpportunity(o: any, input: ReturnType<typeof factsInput>) {
  if (OPEN_DEMO_SLUGS.has(o.slug)) {
    return {
      requirements: [{ key: "demo-open", label: "Open to all workers (demo project)", met: true }],
      met: 1,
      total: 1,
      qualifies: true,
    };
  }
  return checkRequirements(o, input);
}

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
    c.supabase.from("worker_credentials").select("id, credential_slug, title, score, issued_at, is_demo, demonstrated_skills").eq("worker_id", c.userId),
  ]);
  return { profile: p, verification: v, credentials: creds ?? [] };
}
function factsInput(f: Awaited<ReturnType<typeof workerFacts>>) {
  return {
    credentials: f.credentials.map((c: any) => c.credential_slug),
    verified: f.verification?.verification_status === "verified",
    country: f.profile?.country ?? "",
    languages: f.profile ? [f.profile.preferred_language, ...(f.profile.other_languages ?? [])] : [],
    skills: f.profile?.skills ?? [],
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
      credentials: f.credentials.map((c: any) => ({ id: c.id as string, slug: c.credential_slug as string, title: c.title as string, score: c.score as number, issuedAt: c.issued_at as string, isDemo: c.is_demo as boolean, demonstratedSkills: c.demonstrated_skills as string[] })),
      background: p ? { areas: p.experience_areas as string[], description: (p.experience_description ?? "") as string, education: `${p.education_level} · ${p.field_of_study}` } : null,
      languages: p ? [p.preferred_language, ...(p.other_languages ?? [])] as string[] : [],
      region: p?.country ?? "",
      skills: (p?.skills ?? []) as string[],
    };
  });

export const listOpportunities = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireRole(context, "worker");
    const f = await workerFacts(context);
    const input = factsInput(f);
    const { data: opps } = await context.supabase.from("opportunities").select(OPP_COLS).eq("status", "open").order("created_at");
    const { data: assigns } = await context.supabase.from("project_assignments").select("id, opportunity_id, status").eq("worker_id", context.userId);
    const { readAll } = await import("./employer-access.server");
    const db = await admin();
    const taken = opps?.length ? await readAll(db, "project_assignments", "id,opportunity_id", q => q.in("opportunity_id", opps.map(o => o.id)).order("id")) : [];
    return (opps ?? [])
      .map((o: any) => {
        const isOpenDemo = OPEN_DEMO_SLUGS.has(o.slug);
        const remainingRaw = Math.max(0, o.assignment_capacity - taken.filter(a => a.opportunity_id === o.id).length);
        return {
          ...o,
          remaining: isOpenDemo ? Math.max(1, remainingRaw) : remainingRaw,
          check: checkForOpportunity(o, input),
          assignment: (assigns ?? []).find((a: any) => a.opportunity_id === o.id) ?? null,
        };
      })
      .sort((a: any, b: any) => Number(b.check.qualifies) - Number(a.check.qualifies));
  });

export const getOpportunity = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { slug: string }) => ({ slug: String(d.slug) }))
  .handler(async ({ data, context }) => {
    await requireRole(context, "worker");
    const { data: o } = await context.supabase.from("opportunities").select(OPP_COLS).eq("slug", data.slug).maybeSingle();
    if (!o) throw new Error("Opportunity not found");
    const f = await workerFacts(context);
    const { data: a } = await context.supabase.from("project_assignments").select("id, status").eq("worker_id", context.userId).eq("opportunity_id", o.id).maybeSingle();
    const db = await admin();
    const { count } = await db.from("project_assignments").select("id", { count: "exact", head: true }).eq("opportunity_id", o.id);
    const remainingRaw = Math.max(0, o.assignment_capacity - (count ?? 0));
    return {
      ...o,
      remaining: OPEN_DEMO_SLUGS.has(o.slug) ? Math.max(1, remainingRaw) : remainingRaw,
      check: checkForOpportunity(o, factsInput(f)),
      assignment: a ?? null,
    };
  });

export const acceptProject = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { opportunityId: string }) => ({ opportunityId: String(d.opportunityId) }))
  .handler(async ({ data, context }) => {
    await requireRole(context, "worker");
    const { data: o } = await context.supabase.from("opportunities").select(OPP_COLS).eq("id", data.opportunityId).eq("status", "open").maybeSingle();
    if (!o) throw new Error("This project is not open.");
    const isOpenDemo = OPEN_DEMO_SLUGS.has(o.slug);
    const check = checkForOpportunity(o, factsInput(await workerFacts(context)));
    if (!check.qualifies) throw new Error("You do not yet meet all requirements for this project.");
    const sb = await admin();
    const { data: existing } = await sb.from("project_assignments").select("id").eq("worker_id", context.userId).eq("opportunity_id", o.id).maybeSingle();
    if (existing) return { assignmentId: existing.id as string };
    if (isOpenDemo) {
      const { data: inserted, error: insertError } = await sb
        .from("project_assignments")
        .insert({
          opportunity_id: o.id,
          worker_id: context.userId,
          status: "accepted",
          agreed_payment_sats: o.payment_sats,
        })
        .select("id")
        .single();
      if (insertError || !inserted) throw new Error("Could not accept this demo project. Please make sure your profile is saved.");
      return { assignmentId: inserted.id as string };
    }
    const { data: assignmentId, error } = await sb.rpc("accept_project_assignment", { _worker: context.userId, _opportunity: o.id });
    if (error || !assignmentId) throw new Error("Could not accept project. It may be full, past its deadline, or awaiting organization approval.");
    return { assignmentId };
  });

export const getAssignment = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => ({ id: String(d.id) }))
  .handler(async ({ data, context }) => {
    const sb = context.supabase;
    const { data: a } = await sb.from("project_assignments").select("id, status, accepted_at, submitted_at, opportunity_id, revision_feedback, agreed_payment_sats").eq("id", data.id).eq("worker_id", context.userId).maybeSingle();
    if (!a) throw new Error("Assignment not found");
    const [{ data: o }, { data: tasks }, { data: resp }] = await Promise.all([
      sb.from("opportunities").select("title, payment_sats, task_count").eq("id", a.opportunity_id).single(),
      sb.from("production_tasks").select("id, position, title, instructions, context_passage, user_prompt, response_a, response_b, rubric_dimensions, difficulty").eq("opportunity_id", a.opportunity_id).eq("active", true).order("position"),
      sb.from("project_task_responses").select("task_id, selected_preference, selected_dimensions, written_reason").eq("assignment_id", a.id),
    ]);
    const byTask = new Map((resp ?? []).map((r: any) => [r.task_id, r]));
    return { ...a, status: a.status as AssignmentStatus, revision_feedback: (a.revision_feedback ?? null) as string | null, opportunity: o ? { ...o, payment_sats: a.agreed_payment_sats } : null,
      tasks: (tasks ?? []).map((t: any) => { const r: any = byTask.get(t.id); return { ...t, done: !!r, response: r ? { choice: r.selected_preference as string, dimensions: r.selected_dimensions as string[], explanation: r.written_reason as string } : null }; }) };
  });

async function ownAssignment(c: Ctx, id: string) {
  await requireRole(c, "worker");
  const { data: a } = await c.supabase.from("project_assignments").select("id, status, opportunity_id").eq("id", id).eq("worker_id", c.userId).maybeSingle();
  if (!a) throw new Error("Assignment not found");
  if (!workerCanEdit(a.status)) throw new Error("This work has already been submitted.");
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
    const row = { assignment_id: a.id, task_id: t.id, worker_id: context.userId, selected_preference: data.choice, selected_dimensions: data.dimensions, written_reason: data.explanation, submitted_at: new Date().toISOString() };
    const { error } = a.status === "revision_requested"
      ? await sb.from("project_task_responses").upsert(row, { onConflict: "assignment_id,task_id" })
      : await sb.from("project_task_responses").insert(row);
    if (error) throw new Error(error.code === "23505" ? "This task was already submitted." : "Could not save your response.");
    if (a.status === "accepted") await sb.from("project_assignments").update({ status: "in_progress" }).eq("id", a.id).eq("status", "accepted");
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
    const { data: saved, error } = await sb.from("project_assignments").update({ status: "submitted", submitted_at: new Date().toISOString(), revision_feedback: null }).eq("id", a.id).in("status", ["accepted", "in_progress", "revision_requested"]).select("id").maybeSingle();
    if (error || !saved) throw new Error("Could not submit this work. Check that every task is complete and the submission deadline has not passed.");
    return { ok: true };
  });

export const listMyWork = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const sb = context.supabase;
    const { data: as } = await sb.from("project_assignments").select("id, status, accepted_at, submitted_at, approved_at, opportunity_id, revision_feedback, agreed_payment_sats").eq("worker_id", context.userId).order("accepted_at", { ascending: false });
    const ids = (as ?? []).map((a: any) => a.opportunity_id);
    const { data: opps } = ids.length ? await sb.from("opportunities").select("id, title, payment_sats").in("id", ids) : { data: [] };
    const { data: tasks } = ids.length ? await sb.from("production_tasks").select("id, opportunity_id").in("opportunity_id", ids).eq("active", true) : { data: [] };
    const { data: resp } = await sb.from("project_task_responses").select("assignment_id").eq("worker_id", context.userId);
    const { data: pays } = await sb.from("project_payments").select("assignment_id, amount_sats, payment_status").eq("worker_id", context.userId);
    return (as ?? []).map((a: any) => {
      const o = (opps ?? []).find((x: any) => x.id === a.opportunity_id);
      return { id: a.id as string, status: a.status as AssignmentStatus, title: o?.title ?? "Project", payment: a.agreed_payment_sats ?? o?.payment_sats ?? 0, submittedAt: a.submitted_at as string | null, feedback: (a.revision_feedback ?? null) as string | null,
        paymentStatus: ((pays ?? []).find((p: any) => p.assignment_id === a.id)?.payment_status ?? null) as PaymentStatus | null,
        total: (tasks ?? []).filter((t: any) => t.opportunity_id === a.opportunity_id).length, done: (resp ?? []).filter((r: any) => r.assignment_id === a.id).length };
    });
  });

/** Admin-only view of submitted work for testing before the employer review interface exists. */
export const listSubmissionsAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireRole(context, "admin");
    const sb = await admin();
    const { data: as } = await sb.from("project_assignments").select("id, status, worker_id, accepted_at, submitted_at, quality_rating, employer_note, revision_feedback, reviewed_at, opportunities(title, payment_sats), worker_profiles(first_name, professional_display_name)").order("accepted_at", { ascending: false });
    const { data: resp } = await sb.from("project_task_responses").select("assignment_id, selected_preference, selected_dimensions, written_reason, submitted_at, production_tasks(position, title)");
    const { data: pays } = await sb.from("project_payments").select("assignment_id, payment_status, payment_error");
    return (as ?? []).map((a: any) => ({
      id: a.id as string, status: a.status as AssignmentStatus, submittedAt: a.submitted_at as string | null,
      rating: (a.quality_rating ?? null) as string | null, note: (a.employer_note ?? a.revision_feedback ?? null) as string | null,
      paymentStatus: ((pays ?? []).find((p: any) => p.assignment_id === a.id)?.payment_status ?? null) as PaymentStatus | null,
      project: a.opportunities?.title ?? "", payment: a.opportunities?.payment_sats ?? 0,
      worker: a.worker_profiles?.professional_display_name?.trim() || a.worker_profiles?.first_name || "Worker",
      responses: (resp ?? []).filter((r: any) => r.assignment_id === a.id).map((r: any) => ({ position: r.production_tasks?.position ?? 0, title: r.production_tasks?.title ?? "", preference: r.selected_preference as string, dimensions: r.selected_dimensions as string[], reason: r.written_reason as string })).sort((x: any, y: any) => x.position - y.position),
    }));
  });

/** Worker payout destination — only the worker reads or changes her own. */
export const getPayoutSettings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase.from("worker_payout_settings").select("lightning_address").eq("worker_id", context.userId).maybeSingle();
    const { data: pays } = await context.supabase.from("project_payments").select("id, amount_sats, payment_status, approved_at, paid_at, assignment_id").eq("worker_id", context.userId).order("created_at", { ascending: false });
    const sum = (st: string) => (pays ?? []).filter((p: any) => p.payment_status === st).reduce((n: number, p: any) => n + p.amount_sats, 0);
    return { lightningAddress: (data?.lightning_address ?? null) as string | null, ready: sum("ready") + sum("processing"), paid: sum("paid"), payments: pays ?? [] };
  });

export const savePayoutSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { lightningAddress: string | null }) => {
    if (d.lightningAddress === null || d.lightningAddress === "") return { lightningAddress: null };
    const v = normalizeLightningAddress(d.lightningAddress);
    if (!v) throw new Error("Enter a valid BOLT 12 offer (lno1...) or HBA (example@lexe.app).");
    return { lightningAddress: v };
  })
  .handler(async ({ data, context }) => {
    await requireRole(context, "worker");
    const sb = await admin();
    if (data.lightningAddress === null) await sb.from("worker_payout_settings").delete().eq("worker_id", context.userId);
    else {
      const { error } = await sb.from("worker_payout_settings").upsert({ worker_id: context.userId, lightning_address: data.lightningAddress });
      if (error) throw new Error("Could not save your Lightning address.");
    }
    return { ok: true };
  });
