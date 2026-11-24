import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { averageScore, PASS_THRESHOLD, scoreEvaluation, skillScores, unflip, MIN_EXPLANATION, type Preference } from "./evaluation-scoring";

const PUBLIC_COLS = "id, slug, title, context_passage, mode, task_type, difficulty, rubric_dimensions, instructions, user_prompt, response_a, response_b, position";
const CHECKPOINT_SIZE = 5;
export const CREDENTIAL = { slug: "ai-evaluation-specialist", title: "Fursa Certified — AI Evaluation Specialist" };
const PREFS = ["a", "b", "similar", "both_flawed"];


async function requireRole(context: { supabase: any; userId: string }, role: "worker" | "admin") {
  const { data } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: role });
  if (!data) throw new Error("Forbidden");
}
async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}
function cleanInput(d: { taskId: string; choice: string; flipped: boolean; dimensions: string[]; explanation: string }) {
  const choice = PREFS.includes(d.choice) ? (d.choice as Preference) : null;
  if (!choice) throw new Error("Choose which response is better.");
  const explanation = String(d.explanation ?? "").slice(0, 2000);
  if (explanation.trim().length < MIN_EXPLANATION) throw new Error(`Explain your decision in at least ${MIN_EXPLANATION} characters.`);
  return { taskId: String(d.taskId), choice, flipped: Boolean(d.flipped), dimensions: (Array.isArray(d.dimensions) ? d.dimensions : []).map(String).slice(0, 6), explanation };
}

/** Practice overview: tasks (no answers), own attempts, checkpoint status and skill profile. */
export const getPracticeOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const sb = context.supabase;
    const { data: tasks } = await sb.from("practice_tasks").select(PUBLIC_COLS).eq("mode", "practice").eq("active", true).eq("review_status", "approved").order("position");
    const { data: attempts } = await sb.from("worker_practice_attempts").select("practice_task_id, score, reasons, created_at").eq("worker_id", context.userId).not("practice_task_id", "is", null);
    const { data: sessions } = await sb.from("checkpoint_sessions").select("id, status, score, passed, started_at, completed_at").eq("worker_id", context.userId).order("started_at", { ascending: false });
    const { data: cred } = await sb.from("worker_credentials").select("title, score, issued_at").eq("worker_id", context.userId).eq("credential_slug", CREDENTIAL.slug).maybeSingle();
    const best = new Map<string, number>();
    for (const a of attempts ?? []) if (a.practice_task_id) best.set(a.practice_task_id, Math.max(best.get(a.practice_task_id) ?? 0, a.score ?? 0));
    const taskDims = new Map((tasks ?? []).map((t) => [t.id, t.rubric_dimensions]));
    // Skill profile uses the task's rubric dimensions as the "expected" set the worker should have flagged.
    const skills = skillScores((attempts ?? []).map((a) => ({ expected: taskDims.get(a.practice_task_id ?? "") ?? [], picked: a.reasons })));
    const completed = (tasks ?? []).filter((t) => best.has(t.id)).length;
    const finished = (sessions ?? []).filter((s) => s.status === "completed");
    return {
      tasks: (tasks ?? []).map((t) => ({ ...t, bestScore: best.get(t.id) ?? null })),
      completed, total: tasks?.length ?? 0,
      attemptsCount: attempts?.length ?? 0,
      averageQuality: averageScore((attempts ?? []).map((a) => a.score ?? 0)),
      skills,
      checkpointUnlocked: !!tasks?.length && completed === tasks.length,
      inProgressSession: (sessions ?? []).find((s) => s.status === "in_progress")?.id ?? null,
      latestCheckpoint: finished[0] ?? null,
      passed: finished.some((s) => s.passed),
      credential: cred ?? null,
    };
  });

/** One practice task, answers hidden. Order of A/B randomised per load. */
export const getPracticeTask = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { slug: string }) => ({ slug: String(d.slug).slice(0, 100) }))
  .handler(async ({ data, context }) => {
    const { data: t } = await context.supabase.from("practice_tasks").select(PUBLIC_COLS).eq("slug", data.slug).eq("mode", "practice").eq("active", true).eq("review_status", "approved").maybeSingle();
    if (!t) return null;
    const { data: list } = await context.supabase.from("practice_tasks").select("slug, position").eq("mode", "practice").eq("active", true).eq("review_status", "approved").order("position");
    const idx = (list ?? []).findIndex((x) => x.slug === t.slug);
    const flipped = Math.random() < 0.5;
    const { response_a, response_b, ...rest } = t;
    return { ...rest, shownA: flipped ? response_b : response_a, shownB: flipped ? response_a : response_b, flipped, index: idx + 1, total: list?.length ?? 0, nextSlug: list?.[idx + 1]?.slug ?? null };
  });

export const submitPracticeEvaluation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(cleanInput)
  .handler(async ({ data, context }) => {
    await requireRole(context, "worker");
    const db = await admin();
    const { data: task } = await db.from("practice_tasks").select("id, mode, active").eq("id", data.taskId).maybeSingle();
    if (!task || task.mode !== "practice" || !task.active) throw new Error("Task not available.");
    const { data: ref } = await db.from("practice_task_reference_answers").select("*").eq("task_id", data.taskId).single();
    if (!ref) throw new Error("Task not available.");
    const choice = unflip(data.choice, data.flipped);
    const r = scoreEvaluation(ref, choice, data.dimensions, data.explanation);
    const { count } = await db.from("worker_practice_attempts").select("id", { count: "exact", head: true }).eq("worker_id", context.userId).eq("practice_task_id", data.taskId);
    const { error } = await db.from("worker_practice_attempts").insert({
      worker_id: context.userId, practice_task_id: data.taskId, choice, reasons: data.dimensions, explanation: data.explanation,
      choice_correct: r.preferenceCorrect, score: r.score, attempt_number: (count ?? 0) + 1,
    });
    if (error) throw new Error("Unable to save your evaluation.");
    // Express the reference answer in the worker's displayed order.
    const expectedShown = unflip(ref.expected_preference as Preference, data.flipped);
    return { ...r, expectedShown, explanation: ref.expert_explanation, expectedIssues: ref.expected_issues };
  });

/** Start or resume a checkpoint. Prefers unseen tasks; requires the practice set to be complete. */
export const startCheckpoint = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireRole(context, "worker");
    const db = await admin();
    const { data: open } = await db.from("checkpoint_sessions").select("id").eq("worker_id", context.userId).eq("status", "in_progress").maybeSingle();
    if (open) return { sessionId: open.id };
    const { data: practice } = await db.from("practice_tasks").select("id").eq("mode", "practice").eq("active", true).eq("review_status", "approved");
    const { data: done } = await db.from("worker_practice_attempts").select("practice_task_id").eq("worker_id", context.userId).not("practice_task_id", "is", null);
    const doneSet = new Set((done ?? []).map((d) => d.practice_task_id));
    if (!(practice ?? []).every((p) => doneSet.has(p.id))) throw new Error("Complete all practice tasks first.");
    const { data: pool } = await db.from("practice_tasks").select("id").eq("mode", "checkpoint").eq("active", true).eq("review_status", "approved");
    const { data: seen } = await db.from("checkpoint_responses").select("task_id").eq("worker_id", context.userId);
    const seenSet = new Set((seen ?? []).map((s) => s.task_id));
    const shuffled = [...(pool ?? [])].sort(() => Math.random() - 0.5);
    const ordered = [...shuffled.filter((p) => !seenSet.has(p.id)), ...shuffled.filter((p) => seenSet.has(p.id))];
    const ids = ordered.slice(0, CHECKPOINT_SIZE).map((p) => p.id);
    const { data: s, error } = await db.from("checkpoint_sessions").insert({ worker_id: context.userId, task_ids: ids }).select("id").single();
    if (error || !s) throw new Error("Unable to start the checkpoint.");
    return { sessionId: s.id };
  });

/** Current checkpoint task (no answers, no per-task feedback). */
export const getCheckpoint = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { sessionId: string }) => ({ sessionId: String(d.sessionId) }))
  .handler(async ({ data, context }) => {
    const sb = context.supabase;
    const { data: s } = await sb.from("checkpoint_sessions").select("*").eq("id", data.sessionId).eq("worker_id", context.userId).maybeSingle();
    if (!s) return null;
    if (s.status === "completed") {
      const { data: resp } = await sb.from("checkpoint_responses").select("task_id, correct, score").eq("session_id", s.id);
      const db = await admin();
      const { data: tasks } = await db.from("practice_tasks").select("id, user_prompt, practice_task_reference_answers(expected_preference, expert_explanation)").in("id", s.task_ids);
      return {
        status: "completed" as const, score: s.score ?? 0, passed: !!s.passed, total: s.task_ids.length,
        review: s.task_ids.map((id: string) => {
          const t = (tasks ?? []).find((x) => x.id === id);
          const r = (resp ?? []).find((x) => x.task_id === id);
          const ref = Array.isArray(t?.practice_task_reference_answers) ? t?.practice_task_reference_answers[0] : t?.practice_task_reference_answers;
          return { id, prompt: t?.user_prompt ?? "", correct: !!r?.correct, score: r?.score ?? 0, explanation: ref?.expert_explanation ?? "" };
        }),
      };
    }
    const db = await admin();
    const { data: answered } = await db.from("checkpoint_responses").select("task_id").eq("session_id", s.id);
    const answeredSet = new Set((answered ?? []).map((a) => a.task_id));
    const nextId = s.task_ids.find((id: string) => !answeredSet.has(id));
    const { data: t } = nextId ? await sb.from("practice_tasks").select(PUBLIC_COLS).eq("id", nextId).single() : { data: null };
    if (!t) return { status: "in_progress" as const, task: null, index: answeredSet.size, total: s.task_ids.length };
    const flipped = Math.random() < 0.5;
    const { response_a, response_b, ...rest } = t;
    return { status: "in_progress" as const, index: answeredSet.size + 1, total: s.task_ids.length, task: { ...rest, shownA: flipped ? response_b : response_a, shownB: flipped ? response_a : response_b, flipped } };
  });

export const submitCheckpointResponse = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { sessionId: string; taskId: string; choice: string; flipped: boolean; dimensions: string[]; explanation: string }) => ({ sessionId: String(d.sessionId), ...cleanInput(d) }))
  .handler(async ({ data, context }) => {
    await requireRole(context, "worker");
    const db = await admin();
    const { data: s } = await db.from("checkpoint_sessions").select("*").eq("id", data.sessionId).eq("worker_id", context.userId).maybeSingle();
    if (!s || s.status !== "in_progress" || !s.task_ids.includes(data.taskId)) throw new Error("This checkpoint is not open.");
    const { data: ref } = await db.from("practice_task_reference_answers").select("*").eq("task_id", data.taskId).single();
    if (!ref) throw new Error("Task not available.");
    const choice = unflip(data.choice, data.flipped);
    const r = scoreEvaluation(ref, choice, data.dimensions, data.explanation);
    const { error } = await db.from("checkpoint_responses").insert({
      session_id: s.id, worker_id: context.userId, task_id: data.taskId, selected_preference: choice,
      selected_dimensions: data.dimensions, written_reason: data.explanation, score: r.score, correct: r.preferenceCorrect,
    });
    if (error) throw new Error("This task was already answered.");
    const { data: all } = await db.from("checkpoint_responses").select("score").eq("session_id", s.id);
    if ((all ?? []).length >= s.task_ids.length) {
      const score = averageScore((all ?? []).map((a) => a.score));
      const passed = score >= PASS_THRESHOLD;
      await db.from("checkpoint_sessions").update({ status: "completed", score, passed, completed_at: new Date().toISOString() }).eq("id", s.id);
      // The credential is issued only by demonstrated competency, never by lesson completion.
      if (passed) await db.from("worker_credentials").upsert({ worker_id: context.userId, credential_slug: CREDENTIAL.slug, title: CREDENTIAL.title, score, session_id: s.id }, { onConflict: "worker_id,credential_slug", ignoreDuplicates: true });
      return { finished: true };
    }
    return { finished: false };
  });

/** Admin: per-worker training performance and the task library with hidden answers. */
export const getTrainingAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireRole(context, "admin");
    const sb = context.supabase;
    const [{ data: workers }, { data: lessons }, { data: progress }, { data: attempts }, { data: sessions }, { data: tasks }] = await Promise.all([
      sb.from("worker_profiles").select("user_id, first_name, last_name, country").eq("onboarding_completed", true),
      sb.from("training_lessons").select("id"),
      sb.from("worker_lesson_progress").select("worker_id, lesson_id"),
      sb.from("worker_practice_attempts").select("worker_id, score, practice_task_id").not("practice_task_id", "is", null),
      sb.from("checkpoint_sessions").select("worker_id, status, score, passed, completed_at").order("completed_at", { ascending: false }),
      sb.from("practice_tasks").select("*, practice_task_reference_answers(*)").order("mode").order("position"),
    ]);
    const lessonTotal = lessons?.length ?? 0;
    return {
      workers: (workers ?? []).map((w) => {
        const a = (attempts ?? []).filter((x) => x.worker_id === w.user_id);
        const s = (sessions ?? []).filter((x) => x.worker_id === w.user_id && x.status === "completed");
        return {
          id: w.user_id, name: `${w.first_name} ${w.last_name}`.trim(), country: w.country,
          lessonsDone: (progress ?? []).filter((p) => p.worker_id === w.user_id).length, lessonTotal,
          practiceCompleted: new Set(a.map((x) => x.practice_task_id)).size,
          averageQuality: averageScore(a.map((x) => x.score ?? 0)),
          checkpointAttempts: s.length, latestScore: s[0]?.score ?? null, passed: s.some((x) => x.passed),
        };
      }),
      tasks: (tasks ?? []).map((t) => {
        const ref = Array.isArray(t.practice_task_reference_answers) ? t.practice_task_reference_answers[0] : t.practice_task_reference_answers;
        return { ...t, practice_task_reference_answers: undefined, ref: ref ?? null };
      }),
    };
  });
