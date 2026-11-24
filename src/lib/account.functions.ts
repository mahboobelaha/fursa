import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { primaryRole } from "@/lib/roles";

export const getAccount = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [profile, roles] = await Promise.all([
      context.supabase.from("profiles").select("display_name").eq("id", context.userId).single(),
      context.supabase.from("user_roles").select("role").eq("user_id", context.userId),
    ]);
    if (profile.error || roles.error)
      throw new Error("Unable to load your account. Please try again.");
    return {
      displayName: profile.data.display_name,
      role: primaryRole(roles.data.map((r) => r.role)),
    };
  });
