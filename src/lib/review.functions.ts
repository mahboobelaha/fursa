import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { canReview, QUALITY_RATINGS, type AssignmentStatus, type PaymentStatus, type QualityRating } from "./opportunity-requirements";
import { employerDisplayName } from "./worker-options";

type Ctx = { supabase: any; userId: string };
async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}
async function requireEmployer(c: Ctx) {
  const { data } = await c.supabase.rpc("has_role", { _user_id: c.userId, _role: "employer" });
  if (!data) throw new Error("Forbidden");
}
/** Projects this employer may review: their own, plus unowned demo projects for the prototype. */
async function employerOpportunityIds(sb: any, userId: string): Promise<string[]> {
  const { data } = await sb.from("opportunities").select("id").or(`employer_id.eq.${userId},employer_id.is.null`);
  return (data ?? []).map((o: any) => o.id as string);
}
/** Employer-safe worker summary: first name/alias, verification flag, credentials, region, languages, skills only. */
async function safeWorkers(sb: any, ids: string[]) {
  if (!ids.length) return new Map<string, any>();
  const [{ data: ps }, { data: vs }, { data: cs }] = await Promise.all([
    sb.from("worker_profiles").select("user_id, first_name, professional_display_name, country, preferred_language, other_languages, skills").in("user_id", ids),
    sb.from("worker_verifications").select("worker_id, verification_status, organization_name").in("worker_id", ids),
    sb.from("worker_credentials").select("worker_id, title, score").in("worker_id", ids),
  ]);
  const m = new Map<string, any>();
  for (const p of ps ?? []) {
    const v = (vs ?? []).find((x: any) => x.worker_id === p.user_id);
    m.set(p.user_id, {
      name: employerDisplayName(p),
      verified: v?.verification_status === "verified",
      organization: v?.organization_name ?? "Digital Citizen Fund",
      credentials: (cs ?? []).filter((c: any) => c.worker_id === p.user_id).map((c: any) => ({ title: c.title as string, score: c.score as number })),
      region: p.country as string,
      languages: [p.preferred_language, ...(p.other_languages ?? [])] as string[],
      skills: (p.skills ?? []) as string[],
    });
  }
  return m;
}

export const getEmployerDashboard = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireEmployer(context);
    const sb = await admin();
    const oppIds = await employerOpportunityIds(sb, context.userId);
    if (!oppIds.length) return { stats: { active: 0, pending: 0, approved: 0, paymentsPending: 0 }, items: [] };
    const { data: as } = await sb.from("project_assignments").select("id, status, worker_id, submitted_at, approved_at, opportunity_id, opportunities(title, payment_sats)").in("opportunity_id", oppIds).order("submitted_at", { ascending: false });
    const { data: pays } = await sb.from("project_payments").select("assignment_id, payment_status").in("assignment_id", (as ?? []).map((a: any) => a.id).concat(["00000000-0000-0000-0000-000000000000"]));
    const { data: tasks } = await sb.from("production_tasks").select("id, opportunity_id").in("opportunity_id", oppIds).eq("active", true);
    const { data: resp } = await sb.from("project_task_responses").select("assignment_id").in("assignment_id", (as ?? []).map((a: any) => a.id).concat(["00000000-0000-0000-0000-000000000000"]));
    const workers = await safeWorkers(sb, [...new Set((as ?? []).map((a: any) => a.worker_id as string))]);
    const items = (as ?? []).map((a: any) => {
      const w = workers.get(a.worker_id);
      return {
        id: a.id as string, status: a.status as AssignmentStatus, project: a.opportunities?.title ?? "", payment: a.opportunities?.payment_sats ?? 0,
        submittedAt: a.submitted_at as string | null, worker: w?.name ?? "Worker", verified: !!w?.verified, organization: w?.organization ?? "",
        credentials: (w?.credentials ?? []).map((c: any) => c.title as string) as string[],
        done: (resp ?? []).filter((r: any) => r.assignment_id === a.id).length,
        total: (tasks ?? []).filter((t: any) => t.opportunity_id === a.opportunity_id).length,
        paymentStatus: ((pays ?? []).find((p: any) => p.assignment_id === a.id)?.payment_status ?? null) as PaymentStatus | null,
      };
    });
    return {
      stats: {
        active: new Set(items.filter((i) => i.status !== "paid").map((i) => i.project)).size,
        pending: items.filter((i) => i.status === "submitted").length,
        approved: items.filter((i) => i.status === "approved" || i.status === "paid").length,
        paymentsPending: items.filter((i) => i.paymentStatus === "ready" || i.paymentStatus === "processing").length,
      },
      items,
    };
  });

async function employerAssignment(c: Ctx, id: string) {
  await requireEmployer(c);
  const sb = await admin();
  const { data: a } = await sb.from("project_assignments").select("id, status, worker_id, submitted_at, approved_at, opportunity_id, quality_rating, employer_note, revision_feedback").eq("id", id).maybeSingle();
  if (!a) throw new Error("Submission not found");
  const allowed = await employerOpportunityIds(sb, c.userId);
  if (!allowed.includes(a.opportunity_id)) throw new Error("Submission not found");
  return { sb, a };
}

export const getSubmissionForReview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => ({ id: String(d.id) }))
  .handler(async ({ data, context }) => {
    const { sb, a } = await employerAssignment(context, data.id);
    const [{ data: o }, { data: tasks }, { data: resp }, { data: pay }, { data: payout }] = await Promise.all([
      sb.from("opportunities").select("title, payment_sats").eq("id", a.opportunity_id).single(),
      sb.from("production_tasks").select("id, position, title, user_prompt, response_a, response_b").eq("opportunity_id", a.opportunity_id).eq("active", true).order("position"),
      sb.from("project_task_responses").select("task_id, selected_preference, selected_dimensions, written_reason").eq("assignment_id", a.id),
      sb.from("project_payments").select("amount_sats, payment_status").eq("assignment_id", a.id).maybeSingle(),
      sb.from("worker_payout_settings").select("worker_id").eq("worker_id", a.worker_id).maybeSingle(),
    ]);
    const w = (await safeWorkers(sb, [a.worker_id])).get(a.worker_id);
    return {
      id: a.id as string, status: a.status as AssignmentStatus, submittedAt: a.submitted_at as string | null,
      rating: (a.quality_rating ?? null) as QualityRating | null, note: (a.employer_note ?? null) as string | null, revisionFeedback: (a.revision_feedback ?? null) as string | null,
      project: o?.title ?? "", payment: o?.payment_sats ?? 0,
      worker: w ?? { name: "Worker", verified: false, organization: "", credentials: [], region: "", languages: [], skills: [] },
      payment_record: pay ? { amount: pay.amount_sats as number, status: pay.payment_status as PaymentStatus } : null,
      hasPayoutAddress: !!payout,
      tasks: (tasks ?? []).map((t: any) => {
        const r: any = (resp ?? []).find((x: any) => x.task_id === t.id);
        return { id: t.id as string, position: t.position as number, title: t.title as string, prompt: t.user_prompt as string, a: t.response_a as string, b: t.response_b as string,
          response: r ? { choice: r.selected_preference as string, dimensions: r.selected_dimensions as string[], reason: r.written_reason as string } : null };
      }),
    };
  });

export const reviewSubmission = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string; decision: "approve" | "revision"; rating: string; note?: string }) => {
    if (d.decision !== "approve" && d.decision !== "revision") throw new Error("Invalid decision");
    if (!(QUALITY_RATINGS as readonly string[]).includes(d.rating)) throw new Error("Choose an overall quality rating.");
    const note = String(d.note ?? "").trim().slice(0, 2000);
    if (d.decision === "revision" && note.length < 10) throw new Error("Explain what needs revising (at least 10 characters).");
    return { id: String(d.id), decision: d.decision, rating: d.rating, note };
  })
  .handler(async ({ data, context }) => {
    const { sb, a } = await employerAssignment(context, data.id);
    if (!canReview(a.status as AssignmentStatus)) throw new Error("This submission is not awaiting review.");
    const now = new Date().toISOString();
    if (data.decision === "revision") {
      await sb.from("project_assignments").update({ status: "revision_requested", quality_rating: data.rating, revision_feedback: data.note, employer_note: null, reviewed_by: context.userId, reviewed_at: now }).eq("id", a.id).eq("status", "submitted");
      return { ok: true };
    }
    const { data: o } = await sb.from("opportunities").select("payment_sats").eq("id", a.opportunity_id).single();
    const { data: payout } = await sb.from("worker_payout_settings").select("lightning_address").eq("worker_id", a.worker_id).maybeSingle();
    const { error } = await sb.from("project_assignments").update({ status: "approved", approved_at: now, quality_rating: data.rating, employer_note: data.note || null, reviewed_by: context.userId, reviewed_at: now }).eq("id", a.id).eq("status", "submitted");
    if (error) throw new Error("Could not approve this work.");
    await sb.from("project_payments").upsert({ assignment_id: a.id, worker_id: a.worker_id, amount_sats: o?.payment_sats ?? 0, lightning_address: payout?.lightning_address ?? null, payment_status: "ready", approved_at: now }, { onConflict: "assignment_id" });
    return { ok: true };
  });
