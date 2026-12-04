import { AlertTriangle } from "lucide-react";
import { useState } from "react";
import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, ArrowRight, Check, X } from "lucide-react";
import { toast } from "sonner";
import { lessonQuery, trainingQuery } from "@/lib/training-query";
import { completeLesson, submitPractice, type LessonStep } from "@/lib/training.functions";
import { pageHead } from "@/lib/metadata";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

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
  const qc = useQueryClient();
  const navigate = useNavigate();
  const complete = useServerFn(completeLesson);
  if (!l) return null;
  const step = l.steps[i];
  const gated = step?.type === "check" || step?.type === "practice";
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
      toast.success("Lesson complete");
      if (nextLesson) navigate({ to: "/worker/training/$lesson", params: { lesson: nextLesson.slug } });
      else navigate({ to: "/worker/training" });
      setI(0); setDoneSteps([]);
    } catch (e) { toast.error((e as Error).message); } finally { setSaving(false); }
  }

  return (
    <div className="py-8 max-w-3xl">
      <Link to="/worker/training" className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1"><ArrowLeft size={14} />Training</Link>
      <p className="eyebrow mt-6">Module {l.module?.position} · Lesson {l.position} of {l.siblings.length}</p>
      <h1 className="section-title mt-2">{l.title}</h1>
      <div className="mt-5 flex gap-1" aria-label="Lesson steps">
        {l.steps.map((_, k) => <div key={k} className={`h-1.5 flex-1 rounded-full ${k < i ? "bg-primary" : k === i ? "bg-primary/50" : "bg-border"}`} />)}
      </div>
      <div className="mt-8" key={`${slug}-${i}`}>
        {step && <Step step={step} tasks={l.tasks} onDone={() => setStepDone(true)} />}
      </div>
      <div className="mt-8 flex justify-between gap-3">
        <Button variant="outline" onClick={() => { if (i > 0) setI(i - 1); else if (prevLesson) navigate({ to: "/worker/training/$lesson", params: { lesson: prevLesson.slug } }); else navigate({ to: "/worker/training" }); }}><ArrowLeft />{i === 0 ? (prevLesson ? "Previous lesson" : "Training") : "Back"}</Button>
        {last
          ? <Button disabled={(gated && !stepDone) || saving} onClick={finish}>{l.completed ? "Continue" : "Complete lesson"} <ArrowRight /></Button>
          : <Button disabled={gated && !stepDone} onClick={() => setI(i + 1)}>Continue <ArrowRight /></Button>}
      </div>
    </div>
  );
}

function Step({ step, tasks, onDone }: { step: LessonStep; tasks: Task[]; onDone: () => void }) {
  if (step.type === "learn") return (
    <div><p className="eyebrow">Learn</p><h2 className="text-xl font-semibold mt-2">{step.title}</h2><p className="section-copy mt-3">{step.body}</p>
      {step.list && <ul className="mt-4 grid gap-2 sm:grid-cols-2">{step.list.map((x) => <li key={x} className="rounded-md border border-border px-3 py-2 text-sm">{x}</li>)}</ul>}</div>
  );
  if (step.type === "criteria") return (
    <div><p className="eyebrow">Learn</p><h2 className="text-xl font-semibold mt-2">{step.title}</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">{step.items.map((c) => <div key={c.name} className="rounded-lg border border-border bg-card p-4"><p className="font-medium">{c.name}</p><p className="text-sm text-muted-foreground mt-1">{c.body}</p></div>)}</div></div>
  );
  if (step.type === "example") return (
    <div><p className="eyebrow">See an example</p>
      <div className="mt-3 rounded-lg border border-border overflow-hidden">
        <div className="p-4 bg-secondary"><p className="text-xs text-muted-foreground">User prompt</p><p className="mt-1">{step.prompt}</p></div>
        <div className="p-4"><p className="text-xs text-muted-foreground">AI response</p><p className="mt-1">{step.response}</p></div>
      </div>
      <p className="mt-4 rounded-md border-l-2 border-primary pl-4 text-sm">{step.note}</p></div>
  );
  if (step.type === "check") return <Check1 step={step} onDone={onDone} />;
  const task = tasks.find((t) => t.slug === step.task);
  return task ? <Practice task={task} onDone={onDone} /> : null;
}

function Check1({ step, onDone }: { step: Extract<LessonStep, { type: "check" }>; onDone: () => void }) {
  const [wrong, setWrong] = useState<number[]>([]);
  const [solved, setSolved] = useState(false);
  const last = wrong[wrong.length - 1];
  function choose(k: number) {
    if (k === step.answer) { setSolved(true); onDone(); }
    else setWrong((w) => (w.includes(k) ? w : [...w, k]));
  }
  return (
    <div><p className="eyebrow">Try it</p><h2 className="text-xl font-semibold mt-2">{step.question}</h2>
      <div className="mt-4 grid gap-2">
        {step.options.map((o, k) => {
          const isWrong = wrong.includes(k);
          const cls = solved && k === step.answer ? "border-primary bg-primary/10 font-medium"
            : isWrong ? "border-destructive/40 bg-destructive/5 text-muted-foreground line-through opacity-60 cursor-not-allowed"
            : solved ? "border-border opacity-60" : "border-border hover:bg-secondary";
          return <button key={o} type="button" disabled={solved || isWrong} aria-pressed={isWrong || (solved && k === step.answer)} onClick={() => choose(k)}
            className={`rounded-md border px-4 py-3 text-left text-sm ${cls}`}>{o}</button>;
        })}
      </div>
      {solved && <p className="mt-4 text-sm"><strong>Correct. </strong>{step.explain}</p>}
      {!solved && last !== undefined && (wrong.length >= 2
        ? <div role="alert" className="mt-4 flex gap-3 rounded-lg border-2 border-destructive bg-destructive/10 p-4 text-sm"><AlertTriangle className="shrink-0 text-destructive" size={20} /><div><p className="font-semibold text-destructive">That's {wrong.length} incorrect answers.</p><p className="mt-1">Re-read the question carefully and think about which rule the AI broke. Pick another answer to continue.</p></div></div>
        : <p role="status" className="mt-4 text-sm"><strong>Not quite. </strong>That answer isn't right. Try again to continue.</p>)}
    </div>
  );
}

function Practice({ task, onDone }: { task: Task; onDone: () => void }) {
  const [choice, setChoice] = useState("");
  const [reasons, setReasons] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [fb, setFb] = useState<Awaited<ReturnType<typeof submitPractice>> | null>(null);
  const submit = useServerFn(submitPractice);
  const reset = () => { setChoice(""); setReasons([]); setText(""); setFb(null); };
  async function go() {
    setBusy(true);
    try { setFb(await submit({ data: { taskId: task.id, choice, reasons, explanation: text } })); onDone(); }
    catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  }
  const label = (v: string) => task.reason_options.find((r) => r.value === v)?.label ?? v;
  return (
    <div>
      <p className="eyebrow">Practice task</p>
      <p className="section-copy mt-2 text-sm">{task.instructions}</p>
      <div className="mt-4 rounded-lg border border-border overflow-hidden">
        <div className="p-4 bg-secondary"><p className="text-xs font-medium text-muted-foreground">User prompt</p><p className="mt-1">{task.user_prompt}</p></div>
        <div className="grid md:grid-cols-2 md:divide-x divide-border border-t border-border">
          <div className="p-4"><p className="text-xs font-medium text-muted-foreground">AI Response A</p><p className="mt-1 text-sm">{task.response_a}</p></div>
          <div className="p-4 border-t md:border-t-0 border-border"><p className="text-xs font-medium text-muted-foreground">AI Response B</p><p className="mt-1 text-sm">{task.response_b}</p></div>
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
          {task.reason_options.map((o) => { const on = reasons.includes(o.value); return <Button key={o.value} type="button" size="sm" variant={on ? "default" : "outline"} onClick={() => setReasons(on ? reasons.filter((r) => r !== o.value) : [...reasons, o.value])}>{on && <Check />}{o.label}</Button>; })}
        </div>
      </fieldset>
      <label className="mt-5 block font-medium" htmlFor="explain">Explain your decision</label>
      <Textarea id="explain" className="mt-2" rows={3} maxLength={2000} disabled={!!fb} value={text} onChange={(e) => setText(e.target.value)} placeholder="Which criteria mattered most, and what did you notice?" />
      {!fb && <Button className="mt-4" disabled={!choice || reasons.length === 0 || text.trim().length < 10 || busy} onClick={go}>Submit evaluation</Button>}
      {fb && (
        <div className={`mt-6 rounded-lg border p-5 ${fb.choice_correct ? "border-primary bg-primary/5" : "border-destructive bg-destructive/5"}`}>
          <p className="font-semibold flex items-center gap-2">{fb.choice_correct ? <><Check size={18} />Good evaluation.</> : <><X size={18} />Let's review this one.</>}</p>
          <p className="mt-2 text-sm">{fb.feedback}</p>
          {fb.missed_issue && <p className="mt-3 text-sm"><strong>Something to notice: </strong>{fb.missed_issue}</p>}
          <p className="mt-3 text-xs text-muted-foreground">Key criteria: {fb.expected_reasons.map(label).join(", ")}</p>
          <Button variant="outline" size="sm" className="mt-4" onClick={reset}>Try another example</Button>
        </div>
      )}
    </div>
  );
}
