import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { canReview, QUALITY_RATINGS, type AssignmentStatus, type PaymentStatus, type QualityRating } from "./opportunity-requirements";
import { assertPaymentRequest } from "./employer-rules";

type Ctx = { supabase: any; userId: string };
async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}
async function requireEmployer(c: Ctx) {
  const { employerAccess } = await import("./employer-access.server");
  await employerAccess(c, true);
}
/** Projects this employer may review: their own, plus unowned demo projects for the prototype. */
async function employerOpportunityIds(sb: any, userId: string): Promise<string[]> {
  const { data } = await sb.from("opportunities").select("id").or(`employer_id.eq.${userId},employer_id.is.null`);
  return (data ?? []).map((o: any) => o.id as string);
}
/** Employer-safe worker summary: first name/alias, verification flag, credentials, region, languages, skills only. */
async function safeWorkers(sb: any, ids: string[]) {
  const access = await import("./employer-access.server");
  return access.safeWorkers(sb, ids);
}

export const getEmployerDashboard = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { employerAccess } = await import("./employer-access.server");
    await employerAccess(context);
    const { data: v } = await context.supabase.from("employer_verifications").select("verification_status").eq("employer_id", context.userId).maybeSingle();
    if (v?.verification_status !== "verified") return { stats: { active: 0, pending: 0, approved: 0, paymentsPending: 0, workers: 0, paymentsCompleted: 0 }, items: [] };
    const sb = await admin();
    const { count: activeProjects } = await context.supabase.from("opportunities").select("id", { count: "exact", head: true }).eq("employer_id", context.userId).eq("status", "open");
    const oppIds = await employerOpportunityIds(sb, context.userId);
    if (!oppIds.length) return { stats: { active: 0, pending: 0, approved: 0, paymentsPending: 0, workers: 0, paymentsCompleted: 0 }, items: [] };
    const { data: as } = await sb.from("project_assignments").select("id, status, worker_id, submitted_at, approved_at, opportunity_id, agreed_payment_sats, opportunities(title, payment_sats, is_demo)").in("opportunity_id", oppIds).order("submitted_at", { ascending: false });
    const { data: pays } = await sb.from("project_payments").select("assignment_id, payment_status").in("assignment_id", (as ?? []).map((a: any) => a.id).concat(["00000000-0000-0000-0000-000000000000"]));
    const { data: tasks } = await sb.from("production_tasks").select("id, opportunity_id").in("opportunity_id", oppIds).eq("active", true);
    const { data: resp } = await sb.from("project_task_responses").select("assignment_id").in("assignment_id", (as ?? []).map((a: any) => a.id).concat(["00000000-0000-0000-0000-000000000000"]));
    const workers = await safeWorkers(sb, [...new Set((as ?? []).map((a: any) => a.worker_id as string))]);
    const items = (as ?? []).map((a: any) => {
      const w = workers.get(a.worker_id);
      return {
        id: a.id as string, status: a.status as AssignmentStatus, project: a.opportunities?.title ?? "", payment: a.agreed_payment_sats ?? 0, isDemo: !!a.opportunities?.is_demo,
        submittedAt: a.submitted_at as string | null, worker: w?.name ?? "Worker", verified: !!w?.verified, organization: w?.organization ?? "",
        credentials: (w?.credentials ?? []).map((c: any) => c.title as string) as string[],
        done: (resp ?? []).filter((r: any) => r.assignment_id === a.id).length,
        total: (tasks ?? []).filter((t: any) => t.opportunity_id === a.opportunity_id).length,
        paymentStatus: ((pays ?? []).find((p: any) => p.assignment_id === a.id)?.payment_status ?? null) as PaymentStatus | null,
      };
    });
    return {
      stats: {
        active: activeProjects ?? 0,
        pending: items.filter((i) => i.status === "submitted").length,
        approved: items.filter((i) => i.status === "approved" || i.status === "paid").length,
        paymentsPending: items.filter((i) => i.paymentStatus === "ready" || i.paymentStatus === "processing").length,
        workers: new Set((as ?? []).map((a: any) => a.worker_id)).size,
        paymentsCompleted: items.filter(i => i.paymentStatus === "paid").length,
      },
      items,
    };
  });

async function employerAssignment(c: Ctx, id: string) {
  await requireEmployer(c);
  const sb = await admin();
  const { data: a } = await sb.from("project_assignments").select("id, status, worker_id, submitted_at, approved_at, opportunity_id, quality_rating, employer_note, revision_feedback, agreed_payment_sats, reviewed_by").eq("id", id).maybeSingle();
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
      project: o?.title ?? "", payment: a.agreed_payment_sats ?? 0,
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
    const { error } = await sb.rpc("review_project_assignment", { _employer: context.userId, _id: a.id, _decision: data.decision, _rating: data.rating, _note: data.note });
    if (error) throw new Error("Could not save the review. This work may already have been reviewed.");
    return { ok: true };
  });

/** Integration entry point: authorization and amount checks run even while no provider is connected. */
export const requestWorkerPayment = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d: { assignmentId: string }) => ({ assignmentId: String(d.assignmentId) }))
  .handler(async ({ data, context }) => {
    const { sb, a } = await employerAssignment(context, data.assignmentId);
    const { data: project } = await sb.from("opportunities").select("employer_id").eq("id", a.opportunity_id).single();
    if (!project?.employer_id && a.reviewed_by !== context.userId) throw new Error("Only the reviewing employer may pay this demonstration assignment.");
    const { data: pay } = await sb.from("project_payments").select("payment_status,amount_sats").eq("assignment_id", a.id).maybeSingle();
    if (!pay) throw new Error("No approved payment is ready.");
    assertPaymentRequest(pay.payment_status, a.status, pay.amount_sats, a.agreed_payment_sats);
    const { data: destination } = await sb.from("worker_payout_settings").select("worker_id").eq("worker_id", a.worker_id).maybeSingle();
    if (!destination) throw new Error("The worker must save a Lightning address before payment.");
    // A real provider must be wired here before claiming processing; never create fake receipts or mark paid.
    return { status: "not_connected" as const, message: "No Lightning payment provider is connected. This payment remains awaiting payment; no funds were sent." };
  });
