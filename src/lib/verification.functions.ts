import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type VerificationStatus = "not_submitted" | "pending" | "verified" | "needs_more_info" | "rejected";

export const getMyVerification = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.rpc("my_verification");
    if (error) throw new Error("Unable to load your verification status.");
    const row = data?.[0];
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
    const { error } = await context.supabase.rpc("submit_verification");
    if (error) throw new Error(error.message);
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
    const { error } = await context.supabase.rpc("review_verification", {
      _worker_id: data.workerId,
      _status: data.status,
      _note: data.note,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });
