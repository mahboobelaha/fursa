import { useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, ArrowRight, Award, Check, RotateCcw } from "lucide-react";
import { demoAcademyQuery } from "@/lib/demo-query";
import { saveDemoStage } from "@/lib/demo.functions";
import { pageHead } from "@/lib/metadata";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { TrainingNav, TrainingStep } from "@/components/training-step";
import { shuffledOrder } from "@/lib/shuffle";

export const Route = createFileRoute("/_authenticated/worker/training/demo/$track")({
  head: ({ params }) => pageHead(params.track === "ai-essentials" ? "AI Essentials Demo" : "AI Evaluation Demo", "Complete a short Fursa demo lesson, practice exercise and skills assessment."),
  loader: async ({ context, params }) => { const tracks = await context.queryClient.ensureQueryData(demoAcademyQuery); if (!tracks.some(t => t.slug === params.track)) throw notFound(); },
  component: DemoPlayer,
});
const STAGES = ["Learn", "Practice", "Assess"] as const;
type Question = { prompt: string; options: string[]; responseA?: string; responseB?: string };
function DemoPlayer() {
  const { track } = Route.useParams();
  return <DemoPlayerBody key={track} />;
}
function DemoPlayerBody() {
  const { track: slug } = Route.useParams();
  const { data: tracks } = useSuspenseQuery(demoAcademyQuery);
  const track = tracks.find(t => t.slug === slug);
  const save = useServerFn(saveDemoStage);
  const qc = useQueryClient();
  const [choice, setChoice] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ score: number; passed: boolean } | null>(null);
  const [stage, setStage] = useState(track?.progress?.stage ?? 0);
  const [practiceReady, setPracticeReady] = useState(false);
  if (!track || (slug !== "ai-essentials" && slug !== "ai-evaluation-specialist")) return null;
  const questions = track.assessment as Question[];
  async function act(action: "learn" | "practice" | "assess") {
    if (slug !== "ai-essentials" && slug !== "ai-evaluation-specialist") return;
    if (busy) return;
    setBusy(true); setError(""); setFeedback("");
    try {
      const response = action === "learn"
        ? await save({ data: { action: "learn", track: slug } })
        : action === "practice"
          ? await save({ data: { action: "practice", track: slug, choice: choice ?? -1 } })
          : await save({ data: { action: "assess", track: slug, answers: [answers[0] ?? -1, answers[1] ?? -1] } });
      if (action === "learn") { setStage(1); setChoice(null); setResult(null); setAnswers({}); setPracticeReady(false); }
      if (action === "practice") { setFeedback(response.feedback); setPracticeReady(response.passed); }
      if (action === "assess" && response.score !== null) {
        setResult({ score: response.score, passed: response.passed });
        setFeedback(response.feedback);
        if (response.passed) setStage(3);
      }
      await Promise.all([qc.invalidateQueries({ queryKey: demoAcademyQuery.queryKey }), qc.invalidateQueries({ queryKey: ["worker"] }), qc.invalidateQueries({ queryKey: ["passport"] }), qc.invalidateQueries({ queryKey: ["opportunities"] })]);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save. Please retry."); }
    finally { setBusy(false); }
  }
  const reset = () => { setChoice(null); setAnswers({}); setResult(null); setFeedback(""); setError(""); setPracticeReady(false); };
  const failed = !!result && !result.passed;
  return <div className="ts-page">
    <div className="ts-top"><Link to="/worker/training/demo" className="ts-back"><ArrowLeft size={14} />Demo training</Link><p className="eyebrow">{stage === 3 ? "Complete" : `Step ${stage + 1} of 3 · ${STAGES[stage]}`}</p></div>
    <h1 className="section-title mt-1">{track.title}</h1>
    <div className="mt-3 flex gap-1" aria-label="Training stages">
      {STAGES.map((label, index) => <div key={label} className="ts-seg" data-kind={index === 0 ? "read" : "quiz"} data-state={stage > index ? "done" : stage === index ? "current" : "todo"} />)}
    </div>
    <div className="mt-5 space-y-5">
      {stage === 3 && <section className="space-y-5"><Award size={48} className="text-primary" /><Badge>Demo {slug === "ai-essentials" ? "badge" : "credential"} earned</Badge><h2 className="text-3xl font-semibold">Your skills, demonstrated.</h2><p className="section-copy">Assessment: 100% · Both questions correct</p><p className="text-sm text-muted-foreground">Completed {new Date(track.progress?.completed_at ?? "").toLocaleDateString()}. This award applies to demonstration projects only.</p><div className="flex flex-wrap gap-2">{track.skills.map(skill => <Badge variant="secondary" key={skill}>{skill}</Badge>)}</div><div className="flex flex-wrap gap-3"><Button variant="outline" asChild><Link to="/worker/credentials">View in Skill Passport</Link></Button>{slug === "ai-essentials" && <Button variant="outline" asChild><Link to="/worker/training/demo/$track" params={{ track: "ai-evaluation-specialist" }}>AI Evaluation demo<ArrowRight /></Link></Button>}</div><p className="text-sm text-muted-foreground">DCF verification is also required to accept the demo evaluation project. <Link className="text-primary underline" to="/worker/verification">View verification</Link></p></section>}
      {stage === 0 && <TrainingStep kind="read"><div className="space-y-5"><h2 className="text-2xl font-semibold">{slug === "ai-essentials" ? "A helpful assistant. Not a source of truth." : "Human judgment makes AI better."}</h2><p className="section-copy leading-relaxed">{track.lesson}</p><div className="flex flex-wrap gap-2">{track.skills.map(skill => <Badge key={skill} variant="secondary">{skill}</Badge>)}</div></div></TrainingStep>}
      {stage === 1 && <TrainingStep kind="quiz"><QuestionView key={`${slug}-practice`} question={track.practice as Question} value={choice} onChange={value => { setChoice(value); setFeedback(""); setPracticeReady(false); }} name="practice" disabled={busy || practiceReady} /></TrainingStep>}
      {stage === 2 && <TrainingStep kind="quiz"><div className="space-y-6"><div><h2 className="text-2xl font-semibold">Two questions. Your judgment.</h2><p className="section-copy text-sm mt-2">Both answers must be correct. Results appear after submission.</p></div>{questions.map((question, index) => <div key={index} className="border-b border-border pb-6"><p className="text-xs text-muted-foreground mb-3">Question {index + 1} of 2</p><QuestionView question={question} value={answers[index] ?? null} onChange={value => setAnswers(previous => ({ ...previous, [index]: value }))} name={`assessment-${index}`} disabled={!!result} /></div>)}{failed && <p role="status" className="text-lg font-semibold">{result.score}% · More practice required</p>}</div></TrainingStep>}
      {feedback && stage !== 3 && <p role="status" className="border-l-2 border-primary bg-secondary p-4 text-sm">{feedback}</p>}
      {error && <p role="alert" className="text-destructive">{error}</p>}
    </div>
    <TrainingNav
      back={stage === 3
        ? <Button variant="outline" onClick={() => { setStage(0); reset(); }}><RotateCcw />Practice again</Button>
        : <Button variant="outline" disabled={stage === 0 || busy} onClick={() => { setStage(stage - 1); reset(); }}><ArrowLeft />Back</Button>}
      next={stage === 0 ? <Button disabled={busy} onClick={() => void act("learn")}>Continue to Practice<ArrowRight /></Button>
        : stage === 1 ? (practiceReady
          ? <Button onClick={() => { setStage(2); reset(); }}>Continue to Assessment<ArrowRight /></Button>
          : <Button disabled={busy || choice === null} onClick={() => void act("practice")}>{busy ? "Saving…" : "Check answer"}<Check /></Button>)
        : stage === 2 ? (failed
          ? <Button variant="outline" onClick={() => { setResult(null); setAnswers({}); setFeedback(""); }}><RotateCcw />Retry assessment</Button>
          : <Button disabled={busy || answers[0] === undefined || answers[1] === undefined} onClick={() => void act("assess")}>{busy ? "Saving…" : "Submit assessment"}<ArrowRight /></Button>)
        : <Button asChild><Link to="/worker/opportunities">View Eligible Opportunities<ArrowRight /></Link></Button>}
    />
  </div>;
}
function QuestionView({ question, value, onChange, name, disabled = false }: { question: Question; value: number | null; onChange: (value: number) => void; name: string; disabled?: boolean }) {
  const [order] = useState(() => question.responseA ? question.options.map((_, i) => i) : shuffledOrder(question.options.length));
  return <div className="space-y-4"><p className="font-medium">{question.prompt}</p>{question.responseA && <div className="grid gap-4 sm:grid-cols-2">{[question.responseA, question.responseB].map((response, i) => <article key={i} className="rounded-lg border border-border bg-card p-4"><p className="text-xs text-muted-foreground mb-2">Response {i === 0 ? "A" : "B"}</p><p className="text-sm">{response}</p></article>)}</div>}<RadioGroup value={value === null ? "" : String(value)} onValueChange={v => onChange(Number(v))} disabled={disabled} aria-label={question.prompt}>{order.map(index => <label key={index} htmlFor={`${name}-${index}`} className="flex gap-3 items-start rounded-lg border border-border bg-card p-4 cursor-pointer text-sm"><RadioGroupItem id={`${name}-${index}`} value={String(index)} className="mt-0.5 shrink-0" /><span>{question.options[index]}</span></label>)}</RadioGroup></div>;
}