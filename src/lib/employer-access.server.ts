import { requireApprovedOrganization, professionalWorker } from "./employer-rules";
type Ctx = { supabase: any; userId: string };
export async function employerAccess(c: Ctx, approved = false) {
  const { data: role, error } = await c.supabase.rpc("has_role", {
    _user_id: c.userId,
    _role: "employer",
  });
  if (error || !role) throw new Error("Employer access required.");
  if (approved) {
    const { data: verification, error: e } = await c.supabase
      .from("employer_verifications")
      .select("verification_status")
      .eq("employer_id", c.userId)
      .maybeSingle();
    if (e) throw new Error("Could not check organization approval.");
    requireApprovedOrganization(verification?.verification_status);
  }
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}
export async function readAll(
  db: any,
  table: string,
  columns: string,
  filter?: (query: any) => any,
): Promise<any[]> {
  const rows: any[] = [];
  for (let offset = 0; ; offset += 1000) {
    const base = db.from(table).select(columns);
    const { data, error } = await (filter ? filter(base) : base).range(offset, offset + 999);
    if (error) throw new Error("Could not load workspace data.");
    rows.push(...(data ?? []));
    if (!data || data.length < 1000) return rows;
  }
}
export async function safeWorkers(db: any, ids: string[]) {
  const map = new Map<string, any>();
  for (let offset = 0; offset < ids.length; offset += 200) {
    const chunk = ids.slice(offset, offset + 200);
    const [profiles, verifications, credentials] = await Promise.all([
      readAll(
        db,
        "worker_profiles",
        "user_id,first_name,professional_display_name,skills,preferred_language,other_languages,weekly_hours",
        (q) => q.in("user_id", chunk),
      ),
      readAll(db, "worker_verifications", "worker_id,verification_status,organization_name", (q) =>
        q.in("worker_id", chunk),
      ),
      readAll(db, "worker_credentials", "worker_id,credential_slug,title,score,is_demo", (q) =>
        q.in("worker_id", chunk),
      ),
    ]);
    for (const p of profiles) {
      const v = verifications.find((v) => v.worker_id === p.user_id);
      map.set(p.user_id, {
        ...professionalWorker(p),
        verified: v?.verification_status === "verified",
        organization: v?.organization_name ?? "Digital Citizen Fund",
        region: "",
        credentials: credentials
          .filter((c) => c.worker_id === p.user_id)
          .map((c) => ({
            slug: c.credential_slug,
            title: c.title,
            score: c.score,
            isDemo: c.is_demo,
          })),
      });
    }
  }
  return map;
}
