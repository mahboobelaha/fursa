import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const list = z.array(z.string().trim().min(1).max(60)).max(40);
export const workerProfileSchema = z.object({
  first_name: z.string().trim().min(1).max(60),
  last_name: z.string().trim().min(1).max(60),
  country: z.string().trim().min(1).max(80),
  city_region: z.string().trim().max(80).nullable(),
  preferred_language: z.string().trim().min(1).max(40),
  other_languages: list,
  timezone: z.string().trim().min(1).max(60),
  education_level: z.string().trim().min(1).max(60),
  field_of_study: z.string().trim().min(1).max(100),
  school: z.string().trim().max(120).nullable(),
  graduation_status: z.string().trim().min(1).max(40),
  certifications: z.string().trim().max(500).nullable(),
  experience_areas: list.min(1),
  experience_description: z.string().trim().max(1000).nullable(),
  skills: list.min(1),
  work_interests: list.min(1),
  weekly_hours: z.string().trim().min(1).max(40),
  has_internet: z.boolean(),
  has_computer: z.boolean(),
  has_smartphone: z.boolean(),
});
export type WorkerProfileInput = z.infer<typeof workerProfileSchema>;

export const getWorkerProfile = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("worker_profiles").select("*").eq("user_id", context.userId).maybeSingle();
    if (error) throw new Error("Unable to load your profile. Please try again.");
    return data;
  });

export const saveWorkerProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => workerProfileSchema.parse(d))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("worker_profiles")
      .upsert({ ...data, user_id: context.userId, onboarding_completed: true });
    if (error) {
      console.error(error);
      throw new Error("We couldn't save your profile. Please try again.");
    }
    return { ok: true };
  });
