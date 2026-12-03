import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { privateNoteSchema } from "./admin-organization-rules";

export const getOrganizationAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ employerId: z.uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: admin, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (error || !admin) throw new Error("Admin access required.");
    const { readAll } = await import("./employer-access.server");
    const [organization, verification, projects, history, administrators] = await Promise.all([
      context.supabase.from("employer_organizations").select("*").eq("employer_id", data.employerId).maybeSingle(),
      context.supabase.from("employer_verifications").select("*").eq("employer_id", data.employerId).maybeSingle(),
      readAll(context.supabase, "opportunities", "id,title,status,is_demo,payment_sats,created_at,submission_deadline", (q) => q.eq("employer_id", data.employerId).order("created_at", { ascending: false })),
      readAll(context.supabase, "organization_review_history", "*", (q) => q.eq("employer_id", data.employerId).order("created_at", { ascending: false }).order("id")),
      readAll(context.supabase, "profiles", "id,display_name"),
    ]);
    if (organization.error || verification.error) throw new Error("Could not load organization.");
    if (!organization.data) throw new Error("Organization not found.");
    return {
      organization: organization.data,
      verification: verification.data,
      projects: projects as { id: string; title: string; status: string; is_demo: boolean; payment_sats: number; created_at: string; submission_deadline: string | null }[],
      history: history.map((h) => ({
        id: String(h.id), entryType: String(h.entry_type), previousStatus: h.previous_status as string | null,
        status: String(h.verification_status), feedback: String(h.feedback), internalNote: String(h.internal_note),
        createdAt: String(h.created_at), actorId: h.actor_id as string | null,
        actorName: administrators.find((a) => a.id === h.actor_id)?.display_name as string | undefined ?? null,
      })),
    };
  });
export const addOrganizationNote = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => privateNoteSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { data: admin, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (error || !admin) throw new Error("Admin access required.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error: writeError } = await supabaseAdmin.rpc("add_organization_review_note", {
      _admin: context.userId, _employer: data.employerId, _note: data.note,
    });
    if (writeError) throw new Error("Could not save the private note.");
    return { ok: true };
  });