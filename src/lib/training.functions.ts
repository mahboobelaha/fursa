import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { computeProgress } from "./training-progress";

export type LessonStep =
  | { type: "learn"; title: string; body: string; list?: string[] }
  | { type: "example"; title: string; prompt: string; response: string; note: string }
  | { type: "check"; question: string; options: string[]; answer: number; explain: string }
  | { type: "criteria"; title: string; items: { name: string; body: string }[] }
  | { type: "practice"; task: string };

const PATHWAY = "ai-evaluation-specialist";

export const getTraining = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const sb = context.supabase;
    const { data: p, error } = await sb.from("training_pathways").select("*").eq("slug", PATHWAY).single();
    if (error || !p) throw new Error("Unable to load your training pathway.");
    const { data: mods } = await sb.from("training_modules").select("id, position, title, description, is_available").eq("pathway_id", p.id).order("position");
    const modIds = (mods ?? []).map((m) => m.id);
    const { data: lessons } = modIds.length
      ? await sb.from("training_lessons").select("id, module_id, position, slug, title, summary").in("module_id", modIds).order("position")
      : { data: [] };
    const { data: prog } = await sb.from("worker_lesson_progress").select("lesson_id, completed_at").eq("worker_id", context.userId);
    const completed = new Set((prog ?? []).map((r) => r.lesson_id));
    const modules = (mods ?? []).map((m) => ({ ...m, lessons: (lessons ?? []).filter((l) => l.module_id === m.id).map((l) => ({ ...l, completed: completed.has(l.id) })) }));
    const progress = computeProgress(modules, completed);
    const next = (lessons ?? []).find((l) => l.id === progress.nextLessonId) ?? null;
    // A finished module earns a badge, dated by its last completed lesson.
    const doneAt = new Map((prog ?? []).map((r) => [r.lesson_id, r.completed_at]));
    const badges = modules.filter((m) => progress.perModule.find((x) => x.id === m.id)?.complete).map((m) => ({ moduleId: m.id, position: m.position, title: m.title, lessons: m.lessons.length, earnedAt: m.lessons.map((l) => doneAt.get(l.id) ?? "").sort().at(-1) ?? "" }));
    return { pathway: p, modules, progress, badges, nextLessonSlug: next?.slug ?? null };
  });

export const getLesson = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { slug: string }) => ({ slug: String(d.slug).slice(0, 100) }))
  .handler(async ({ data, context }) => {
    const sb = context.supabase;
    const { data: l } = await sb.from("training_lessons").select("*, training_modules(position, title, is_available)").eq("slug", data.slug).maybeSingle();
    if (!l || !l.training_modules?.is_available) return null;
    const { data: siblings } = await sb.from("training_lessons").select("id, slug, position, title").eq("module_id", l.module_id).order("position");
    const steps = l.content as unknown as LessonStep[];
    const taskSlugs = steps.flatMap((s) => (s.type === "practice" ? [s.task] : []));
    const { data: tasks } = taskSlugs.length
      ? await sb.from("training_practice_tasks").select("id, slug, instructions, user_prompt, response_a, response_b, choice_options, reason_options").in("slug", taskSlugs)
      : { data: [] };
    // Lesson practice is ungraded, so its answers ship with the lesson and are checked in the browser like quiz steps.
    const taskIds = (tasks ?? []).map((t) => t.id);
    const [{ data: done }, answers] = await Promise.all([
      sb.from("worker_lesson_progress").select("lesson_id").eq("worker_id", context.userId).eq("lesson_id", l.id),
      taskIds.length
        ? import("@/integrations/supabase/client.server").then(({ supabaseAdmin }) => supabaseAdmin.from("training_practice_answers").select("task_id, expected_choice, correct_feedback, incorrect_feedback").in("task_id", taskIds)).then((r) => r.data ?? [])
        : Promise.resolve([]),
    ]);
    return {
      id: l.id, slug: l.slug, title: l.title, summary: l.summary, position: l.position,
      module: l.training_modules, steps, completed: (done ?? []).length > 0,
      siblings: siblings ?? [],
      tasks: (tasks ?? []).map((t) => ({ ...t, choice_options: t.choice_options as { value: string; label: string }[], reason_options: t.reason_options as { value: string; label: string }[], answer: answers.find((a) => a.task_id === t.id) ?? null })),
    };
  });

export const completeLesson = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { lessonId: string }) => ({ lessonId: String(d.lessonId) }))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("worker_lesson_progress").upsert({ worker_id: context.userId, lesson_id: data.lessonId }, { onConflict: "worker_id,lesson_id", ignoreDuplicates: true });
    if (error) throw new Error("Unable to save your progress.");
    return { ok: true };
  });

export const submitPractice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { taskId: string; choice: string; reasons: string[]; explanation: string }) => ({
    taskId: String(d.taskId), choice: String(d.choice).slice(0, 20),
    reasons: (Array.isArray(d.reasons) ? d.reasons : []).map(String).slice(0, 10),
    explanation: String(d.explanation ?? "").slice(0, 2000),
  }))
  .handler(async ({ data, context }) => {
    const { data: isWorker } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "worker" });
    if (!isWorker) throw new Error("Only workers can submit practice");
    const { data: profile } = await context.supabase.from("worker_profiles").select("user_id").eq("user_id", context.userId).maybeSingle();
    if (!profile) throw new Error("Complete onboarding first");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: a } = await supabaseAdmin.from("training_practice_answers").select("*").eq("task_id", data.taskId).maybeSingle();
    if (!a) throw new Error("Unknown task");
    const ok = a.expected_choice === data.choice;
    const { error } = await supabaseAdmin.from("worker_practice_attempts").insert({
      worker_id: context.userId, task_id: data.taskId, choice: data.choice, reasons: data.reasons, explanation: data.explanation, choice_correct: ok,
    });
    if (error) throw new Error("Unable to submit your evaluation.");
    return { choice_correct: ok, expected_choice: a.expected_choice, expected_reasons: a.expected_reasons, feedback: ok ? a.correct_feedback : a.incorrect_feedback, missed_issue: a.missed_issue };
  });
