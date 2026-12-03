import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { gradeDemo } from "./demo-training";

const trackSchema = z.enum(["ai-essentials", "ai-evaluation-specialist"]);
const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("learn"), track: trackSchema }),
  z.object({ action: z.literal("practice"), track: trackSchema, choice: z.number().int().min(0).max(2) }),
  z.object({ action: z.literal("assess"), track: trackSchema, answers: z.array(z.number().int().min(0).max(2)).length(2) }),
]);

export const getDemoAcademy = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: role } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "worker" });
    if (!role) throw new Error("Worker access required.");
    const [tracks, progress, attempts] = await Promise.all([
      context.supabase.from("demo_training_tracks").select("slug,title,description,duration,skills,lesson,practice,assessment").order("slug"),
      context.supabase.from("worker_demo_progress").select("track_slug,stage,completed_at").eq("worker_id", context.userId),
      context.supabase.from("worker_demo_attempts").select("track_slug,score,passed,created_at").eq("worker_id", context.userId).order("created_at", { ascending: false }),
    ]);
    if (tracks.error || progress.error || attempts.error) throw new Error("Could not load demo training.");
    return (tracks.data ?? []).map(track => ({ ...track, progress: progress.data?.find(p => p.track_slug === track.slug) ?? null, result: attempts.data?.find(a => a.track_slug === track.slug) ?? null }));
  });

export const saveDemoStage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: z.input<typeof actionSchema>) => actionSchema.parse(input))
  .handler(async ({ context, data }) => {
    const { data: role } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "worker" });
    if (!role) throw new Error("Worker access required.");
    const { data: profile } = await context.supabase.from("worker_profiles").select("onboarding_completed").eq("user_id", context.userId).maybeSingle();
    if (!profile?.onboarding_completed) throw new Error("Complete your profile first.");
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const [reference, curriculum, progress] = await Promise.all([
      db.from("demo_training_answers").select("practice_answer,practice_feedback,assessment_answers").eq("track_slug", data.track).single(),
      context.supabase.from("demo_training_tracks").select("title,skills,practice,assessment").eq("slug", data.track).single(),
      db.from("worker_demo_progress").select("stage,practice_passed,practice_attempts,completed_at").eq("worker_id", context.userId).eq("track_slug", data.track).maybeSingle(),
    ]);
    if (reference.error || curriculum.error || progress.error || !reference.data || !curriculum.data) throw new Error("Could not load this training.");
    const current = progress.data;
    if (current?.completed_at) return { feedback: "Already completed — your demo credential is saved.", score: 100, passed: true };
    let stage = current?.stage ?? 0;
    let practicePassed = current?.practice_passed ?? false;
    let practiceAttempts = current?.practice_attempts ?? 0;
    let feedback = "Lesson completed.";
    let score: number | null = null;
    let passed = false;
    if (data.action === "learn") stage = Math.max(stage, 1);
    if (data.action === "practice") {
      if (stage < 1) throw new Error("Complete the lesson first.");
      const practice = curriculum.data.practice as { options: string[] };
      if (!practice.options[data.choice]) throw new Error("Choose a valid answer.");
      const correct = data.choice === reference.data.practice_answer;
      practiceAttempts += 1;
      practicePassed = practicePassed || correct;
      stage = correct ? Math.max(stage, 2) : stage;
      feedback = `${correct ? "Correct." : "Try again."} ${reference.data.practice_feedback}`;
    }
    if (data.action === "assess") {
      if (stage < 2 || !practicePassed) throw new Error("Complete practice first.");
      const questions = curriculum.data.assessment as { options: string[] }[];
      if (data.answers.some((answer, index) => !questions[index]?.options[answer])) throw new Error("Choose a valid answer for both questions.");
      const result = gradeDemo(data.answers, reference.data.assessment_answers);
      score = result.score;
      passed = result.passed;
      const attempt = await db.from("worker_demo_attempts").insert({ worker_id: context.userId, track_slug: data.track, answers: data.answers, score, passed });
      if (attempt.error) throw new Error("Could not save your assessment. Please retry.");
      feedback = passed ? "Both answers correct. Demo credential earned!" : "More practice required. Review accuracy, instructions and privacy, then try again.";
      if (passed) {
        const credential = await db.from("worker_credentials").upsert({ worker_id: context.userId, credential_slug: `${data.track}-demo`, title: `${curriculum.data.title} — Demo ${data.track === "ai-essentials" ? "Completion Badge" : "Credential"}`, score, is_demo: true, demonstrated_skills: curriculum.data.skills }, { onConflict: "worker_id,credential_slug", ignoreDuplicates: true });
        if (credential.error) throw new Error("Could not save your credential. Please retry.");
        stage = 3;
      }
    }
    const saved = await db.from("worker_demo_progress").upsert({ worker_id: context.userId, track_slug: data.track, stage, practice_passed: practicePassed, practice_attempts: practiceAttempts, completed_at: stage === 3 ? new Date().toISOString() : null }, { onConflict: "worker_id,track_slug" });
    if (saved.error) throw new Error("Could not save progress. Please retry.");
    return { feedback, score, passed };
  });