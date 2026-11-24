import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type VerificationStatus = "not_submitted" | "pending" | "verified" | "needs_more_info" | "rejected";

export const getMyVerification = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // Only safe columns of the caller's own row; internal notes and verifier stay hidden.
    const { data: row, error } = await supabaseAdmin
      .from("worker_verifications")
      .select("organization_name, verification_status, submitted_at, verified_at")
      .eq("worker_id", context.userId)
      .maybeSingle();
    if (error) throw new Error("Unable to load your verification status.");
    return {
      organization: row?.organization_name ?? "Digital Citizen Fund",
      status: (row?.verification_status ?? "not_submitted") as VerificationStatus,
      submittedAt: row?.submitted_at ?? null,
      verifiedAt: row?.verified_at ?? null,
    };
  });

export const submitVerification = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: profile } = await context.supabase
      .from("worker_profiles").select("onboarding_completed").eq("user_id", context.userId).maybeSingle();
    if (!profile?.onboarding_completed) throw new Error("Complete your profile first");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: existing } = await supabaseAdmin
      .from("worker_verifications").select("verification_status").eq("worker_id", context.userId).maybeSingle();
    const now = new Date().toISOString();
    if (!existing) {
      const { error } = await supabaseAdmin.from("worker_verifications")
        .insert({ worker_id: context.userId, verification_status: "pending", submitted_at: now });
      if (error) throw new Error("Unable to submit verification.");
    } else if (["not_submitted", "needs_more_info", "rejected"].includes(existing.verification_status)) {
      // Workers can only move their own request back to pending, never to verified.
      const { error } = await supabaseAdmin.from("worker_verifications")
        .update({ verification_status: "pending", submitted_at: now }).eq("worker_id", context.userId);
      if (error) throw new Error("Unable to submit verification.");
    }
    return { ok: true };
  });

export const listVerificationQueue = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!isAdmin) throw new Error("Forbidden");
    const { data: vs, error } = await context.supabase
      .from("worker_verifications")
      .select("*")
      .order("submitted_at", { ascending: true });
    if (error) throw new Error("Unable to load the verification queue.");
    const ids = vs.map((v) => v.worker_id);
    const { data: ps } = ids.length
      ? await context.supabase.from("worker_profiles").select("*").in("user_id", ids)
      : { data: [] };
    return vs.map((v) => ({ ...v, profile: ps?.find((p) => p.user_id === v.worker_id) ?? null }));
  });

export const reviewVerification = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { workerId: string; status: "verified" | "needs_more_info" | "rejected"; note: string }) => {
    if (!["verified", "needs_more_info", "rejected"].includes(d.status)) throw new Error("Invalid status");
    return { workerId: String(d.workerId), status: d.status, note: String(d.note ?? "").slice(0, 2000) };
  })
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!isAdmin) throw new Error("Forbidden");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const patch: { verification_status: string; verified_at: string | null; verified_by: string; internal_notes?: string } = {
      verification_status: data.status,
      verified_at: data.status === "verified" ? new Date().toISOString() : null,
      verified_by: context.userId,
    };
    if (data.note.trim()) patch.internal_notes = data.note.trim();
    const { data: updated, error } = await supabaseAdmin.from("worker_verifications")
      .update(patch).eq("worker_id", data.workerId).select("worker_id");
    if (error) throw new Error("Unable to save the review.");
    if (!updated?.length) throw new Error("No verification request");
    return { ok: true };
  });
