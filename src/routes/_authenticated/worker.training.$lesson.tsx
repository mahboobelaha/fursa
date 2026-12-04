import { AlertTriangle } from "lucide-react";
import { useState } from "react";
import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { lessonQuery, trainingQuery } from "@/lib/training-query";
import { completeLesson, submitPractice, type LessonStep } from "@/lib/training.functions";
import { pageHead } from "@/lib/metadata";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { TrainingNav, TrainingStep } from "@/components/training-step";
import { shuffledOrder } from "@/lib/shuffle";
import { BadgeCelebration } from "@/components/badge-celebration";

const isAnswered = (s: LessonStep) => s.type === "check" || s.type === "practice";

export const Route = createFileRoute("/_authenticated/worker/training/$lesson")({
  loader: async ({ context, params }) => {
    const l = await context.queryClient.ensureQueryData(lessonQuery(params.lesson));
    if (!l) throw notFound();
    return { title: l.title };
  },
  head: ({ loaderData }) => pageHead(loaderData?.title ?? "Lesson", "Module 1: Foundations of AI Evaluation."),
  component: LessonPage,
});

type Task = NonNullable<Awaited<ReturnType<NonNullable<ReturnType<typeof lessonQuery>["queryFn"]>>>>["tasks"][number];

function LessonPage() {
  const { lesson } = Route.useParams();
  return <LessonPageBody key={lesson} />;
}

function LessonPageBody() {
  const { lesson: slug } = Route.useParams();
  const { data: l } = useSuspenseQuery(lessonQuery(slug));
  const [i, setI] = useState(0);
  const [doneSteps, setDoneSteps] = useState<number[]>([]);
  const [saving, setSaving] = useState(false);
  const [earned, setEarned] = useState<string | null>(null);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const complete = useServerFn(completeLesson);
  if (!l) return null;
  const step = l.steps[i];
  const gated = !!step && isAnswered(step);
  const last = i === l.steps.length - 1;
  const stepDone = l.completed || doneSteps.includes(i);
  const setStepDone = (v: boolean) => { if (v) setDoneSteps((d) => (d.includes(i) ? d : [...d, i])); };
  const prevLesson = l.siblings.find((s) => s.position === l.position - 1);
  const nextLesson = l.siblings.find((s) => s.position === l.position + 1);

  async function finish() {
    if (!l) return;
    setSaving(true);
    try {
      await complete({ data: { lessonId: l.id } });
      await qc.invalidateQueries({ queryKey: ["training"] });
      await qc.invalidateQueries({ queryKey: ["training-lesson"] });
      // Finishing a module's last lesson for the first time earns its badge: celebrate before moving on.
      if (!l.completed && !nextLesson) {
        const fresh = await Promise.resolve().then(() => qc.fetchQuery(trainingQuery)).catch(() => null);
        const badge = fresh?.badges?.find((b) => b.position === l.module?.position);
        if (badge) { setEarned(badge.title); return; }
      }
      toast.success("Lesson complete");
      if (nextLesson) navigate({ to: "/worker/training/$lesson", params: { lesson: nextLesson.slug } });
      else navigate({ to: "/worker/training" });
      setI(0); setDoneSteps([]);
    } catch (e) { toast.error((e as Error).message); } finally { setSaving(false); }
  }

  return (
    <div className="ts-page">
      <div className="ts-top"><Link to="/worker/training" className="ts-back"><ArrowLeft size={14} />Training</Link><p className="eyebrow">Module {l.module?.position} · Lesson {l.position} of {l.siblings.length}</p></div>
      <h1 className="section-title mt-1">{l.title}</h1>
      <div className="mt-3 flex gap-1" aria-label="Lesson steps">
        {l.steps.map((s, k) => <div key={k} className="ts-seg" data-kind={isAnswered(s) ? "quiz" : "read"} data-state={k < i ? "done" : k === i ? "current" : "todo"} />)}
      </div>
      <div className="mt-5" key={`${slug}-${i}`}>
        {step && <Step step={step} tasks={l.tasks} onDone={() => setStepDone(true)} />}
      </div>
      <TrainingNav
        back={<Button variant="outline" disabled={i === 0 && !prevLesson} onClick={() => { if (i > 0) setI(i - 1); else if (prevLesson) navigate({ to: "/worker/training/$lesson", params: { lesson: prevLesson.slug } }); }}><ArrowLeft />Back</Button>}
        next={last
          ? <Button disabled={(gated && !stepDone) || saving} onClick={finish}>{l.completed ? "Continue" : "Complete lesson"} <ArrowRight /></Button>
          : <Button disabled={gated && !stepDone} onClick={() => setI(i + 1)}>Continue <ArrowRight /></Button>}
      />
      {earned && <BadgeCelebration title={`${earned} — Module Badge`} onContinue={() => navigate({ to: "/worker/training" })} onView={() => navigate({ to: "/worker/credentials", hash: `badge-module-${l.module?.position}` })} />}
    </div>
  );
}

function Step({ step, tasks, onDone }: { step: LessonStep; tasks: Task[]; onDone: () => void }) {
  if (step.type === "learn") return (
    <TrainingStep kind="read"><h2 className="text-xl font-semibold">{step.title}</h2><p className="section-copy mt-3">{step.body}</p>
      {step.list && <ul className="mt-4 grid gap-2 sm:grid-cols-2">{step.list.map((x) => <li key={x} className="rounded-md border border-border px-3 py-2 text-sm">{x}</li>)}</ul>}</TrainingStep>
  );
  if (step.type === "criteria") return (
    <TrainingStep kind="read"><h2 className="text-xl font-semibold">{step.title}</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">{step.items.map((c) => <div key={c.name} className="rounded-lg border border-border bg-card p-4"><p className="font-medium">{c.name}</p><p className="text-sm text-muted-foreground mt-1">{c.body}</p></div>)}</div></TrainingStep>
  );
  if (step.type === "example") return (
    <TrainingStep kind="read">
      <div className="rounded-lg border border-border overflow-hidden">
        <div className="p-4 bg-secondary"><p className="text-xs text-muted-foreground">User prompt</p><p className="mt-1">{step.prompt}</p></div>
        <div className="p-4"><p className="text-xs text-muted-foreground">AI response</p><p className="mt-1">{step.response}</p></div>
      </div>
      <p className="mt-4 rounded-md border-l-2 border-primary pl-4 text-sm">{step.note}</p></TrainingStep>
  );
  if (step.type === "check") return <Check1 step={step} onDone={onDone} />;
  const task = tasks.find((t) => t.slug === step.task);
  return task ? <Practice task={task} onDone={onDone} /> : null;
}

function Check1({ step, onDone }: { step: Extract<LessonStep, { type: "check" }>; onDone: () => void }) {
  const [wrong, setWrong] = useState<number[]>([]);
  const [order] = useState(() => shuffledOrder(step.options.length));
  const [solved, setSolved] = useState(false);
  const last = wrong[wrong.length - 1];
  function choose(k: number) {
    if (k === step.answer) { setSolved(true); onDone(); }
    else setWrong((w) => (w.includes(k) ? w : [...w, k]));
  }
  return (
    <TrainingStep kind="quiz"><h2 className="text-xl font-semibold">{step.question}</h2>
      <div className="mt-4 grid gap-2">
        {order.map((k) => {
          const o = step.options[k] ?? "";
          const isWrong = wrong.includes(k);
          const cls = solved && k === step.answer ? "border-primary bg-primary/10 font-medium"
            : isWrong ? "border-destructive/40 bg-destructive/5 text-muted-foreground line-through opacity-60 cursor-not-allowed"
            : solved ? "border-border bg-card opacity-60" : "border-border bg-card hover:bg-secondary";
          return <button key={o} type="button" disabled={solved || isWrong} aria-pressed={isWrong || (solved && k === step.answer)} onClick={() => choose(k)}
            className={`rounded-md border px-4 py-3 text-left text-sm ${cls}`}>{o}</button>;
        })}
      </div>
      <div className="ts-feedback">
        {solved ? <p><strong>Correct. </strong>{step.explain}</p>
          : last === undefined ? null
          : wrong.length >= 2
            ? <p role="alert" className="ts-alert"><AlertTriangle className="shrink-0 text-destructive" size={18} /><span><strong className="text-destructive">That's {wrong.length} incorrect answers. </strong>Use Back to review the lesson, then come back and answer again.</span></p>
            : <p role="status" className="ts-gentle"><span><strong>Not quite. </strong>That answer isn't right. Try again to continue.</span></p>}
      </div>
    </TrainingStep>
  );
}

function Practice({ task, onDone }: { task: Task; onDone: () => void }) {
  const [choice, setChoice] = useState("");
  const [reasons, setReasons] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [fb, setFb] = useState<{ choice_correct: boolean; feedback: string } | null>(null);
  const [misses, setMisses] = useState(0);
  // Which response is shown as A is random per visit; stored values and feedback wording are translated to match.
  const [flipped] = useState(() => shuffledOrder(2)[0] === 1);
  const stored = (v: string) => (!flipped ? v : v === "a" ? "b" : v === "b" ? "a" : v);
  const shown = (s: string) => (flipped ? s.replace(/\bResponse ([AB])\b/g, (_, x: string) => `Response ${x === "A" ? "B" : "A"}`) : s);
  const submit = useServerFn(submitPractice);
  const reset = () => { setChoice(""); setReasons([]); setText(""); setFb(null); };
  function show(r: { choice_correct: boolean; feedback: string }) { if (!r.choice_correct) setMisses((m) => m + 1); setFb(r); onDone(); }
  async function go() {
    const attempt = { data: { taskId: task.id, choice: stored(choice), reasons, explanation: text } };
    // The answer came with the lesson: grade now, and save the attempt without making the learner wait.
    if (task.answer) {
      const ok = task.answer.expected_choice === stored(choice);
      show({ choice_correct: ok, feedback: shown(ok ? task.answer.correct_feedback : task.answer.incorrect_feedback) });
      void submit(attempt).catch(() => undefined);
      return;
    }
    setBusy(true);
    try { const r = await submit(attempt); show({ choice_correct: r.choice_correct, feedback: shown(r.feedback) }); }
    catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  }
  // Stored feedback opens with its own verdict ("Not quite.", "Good evaluation."); bold that instead of adding another.
  const [, lead = "", rest = fb?.feedback ?? ""] = /^(.{1,24}?[.!])\s+(.*)$/s.exec(fb?.feedback ?? "") ?? [];
  return (
    <TrainingStep kind="quiz">
      <p className="section-copy text-sm">{task.instructions}</p>
      <div className="mt-4 rounded-lg border border-border bg-card overflow-hidden">
        <div className="p-4 bg-secondary"><p className="text-xs font-medium text-muted-foreground">User prompt</p><p className="mt-1">{task.user_prompt}</p></div>
        <div className="grid md:grid-cols-2 md:divide-x divide-border border-t border-border">
          <div className="p-4"><p className="text-xs font-medium text-muted-foreground">AI Response A</p><p className="mt-1 text-sm">{flipped ? task.response_b : task.response_a}</p></div>
          <div className="p-4 border-t md:border-t-0 border-border"><p className="text-xs font-medium text-muted-foreground">AI Response B</p><p className="mt-1 text-sm">{flipped ? task.response_a : task.response_b}</p></div>
        </div>
      </div>
      <fieldset className="mt-6" disabled={!!fb}>
        <legend className="font-medium">Which response is better?</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {task.choice_options.map((o) => <Button key={o.value} type="button" size="sm" variant={choice === o.value ? "default" : "outline"} onClick={() => setChoice(o.value)}>{o.label}</Button>)}
        </div>
      </fieldset>
      <fieldset className="mt-5" disabled={!!fb}>
        <legend className="font-medium">Why?</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {task.reason_options.map((o) => { const on = reasons.includes(o.value); return <Button key={o.value} type="button" size="sm" className="ds-chip" aria-pressed={on} variant={on ? "default" : "outline"} onClick={() => setReasons(on ? reasons.filter((r) => r !== o.value) : [...reasons, o.value])}>{o.label}</Button>; })}
        </div>
      </fieldset>
      <label className="mt-5 block font-medium" htmlFor="explain">Explain your decision</label>
      <Textarea id="explain" className="mt-2 bg-card" rows={3} maxLength={2000} disabled={!!fb} value={text} onChange={(e) => setText(e.target.value)} placeholder="Which criteria mattered most, and what did you notice?" />
      {!fb && <Button className="mt-4" disabled={!choice || reasons.length === 0 || text.trim().length < 10 || busy} onClick={go}>Submit evaluation</Button>}
      {fb && (fb.choice_correct
        ? <div className="ts-feedback"><p><strong>{lead} </strong>{rest}</p></div>
        : <div className="ts-feedback"><div role={misses >= 2 ? "alert" : "status"} className={misses >= 2 ? "ts-alert" : "ts-gentle"}>{misses >= 2 && <AlertTriangle className="shrink-0 text-destructive" size={18} />}<div><p>{misses >= 2 ? <><strong className="text-destructive">That's {misses} incorrect answers. </strong>Use Back to review the lesson, then come back and answer again.</> : <><strong>{lead} </strong>{rest}</>}</p><Button variant="outline" size="sm" className="mt-3" onClick={reset}>Try again</Button></div></div></div>)}
    </TrainingStep>
  );
}
