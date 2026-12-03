import { useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Award, Check, RotateCcw } from "lucide-react";
import { demoAcademyQuery } from "@/lib/demo-query";
import { saveDemoStage } from "@/lib/demo.functions";
import { pageHead } from "@/lib/metadata";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

export const Route = createFileRoute("/_authenticated/worker/training/demo/$track")({
  head: ({ params }) => pageHead(params.track === "ai-essentials" ? "AI Essentials Demo" : "AI Evaluation Demo", "Complete a short Fursa demo lesson, practice exercise and skills assessment."),
  loader: async ({ context, params }) => { const tracks = await context.queryClient.ensureQueryData(demoAcademyQuery); if (!tracks.some(t => t.slug === params.track)) throw notFound(); },
  component: DemoPlayer,
});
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
  return <div className="py-10 max-w-4xl mx-auto space-y-6">
    <header><Button variant="ghost" size="sm" asChild><Link to="/worker/training/demo">← Demo academy</Link></Button><div className="mt-4"><Badge variant="secondary">Demo Training</Badge><h1 className="section-title mt-3">{track.title}</h1></div></header>
    <ol aria-label="Training stages" className="grid grid-cols-3 border-y border-border py-4 gap-3">{["Learn", "Practice", "Assess"].map((label, index) => <li key={label} className={`flex items-center gap-2 text-sm ${stage >= index ? "text-primary" : "text-muted-foreground"}`}><span className="h-7 w-7 shrink-0 rounded-full bg-secondary grid place-items-center">{stage > index ? <Check size={14} /> : index + 1}</span>{label}</li>)}</ol>
    {stage === 3 ? <section className="py-6 space-y-5"><Award size={48} className="text-primary" /><Badge>Demo {slug === "ai-essentials" ? "badge" : "credential"} earned</Badge><h2 className="text-3xl font-semibold">Your skills, demonstrated.</h2><p className="section-copy">Assessment: 100% · Both questions correct</p><p className="text-sm text-muted-foreground">Completed {new Date(track.progress?.completed_at ?? "").toLocaleDateString()}. This award applies to demonstration projects only.</p><div className="flex flex-wrap gap-2">{track.skills.map(skill => <Badge variant="secondary" key={skill}>{skill}</Badge>)}</div><div className="flex flex-wrap gap-3"><Button asChild><Link to="/worker/opportunities">View Eligible Opportunities<ArrowRight /></Link></Button><Button variant="outline" asChild><Link to="/worker/credentials">View in Skill Passport</Link></Button>{slug === "ai-essentials" && <Button variant="outline" asChild><Link to="/worker/training/demo/$track" params={{ track: "ai-evaluation-specialist" }}>AI Evaluation demo<ArrowRight /></Link></Button>}</div><p className="text-sm text-muted-foreground">DCF verification is also required to accept the demo evaluation project. <Link className="text-primary underline" to="/worker/verification">View verification</Link></p></section> : <>
      {stage === 0 && <section className="py-5 space-y-5"><p className="eyebrow">Learn</p><h2 className="text-2xl font-semibold">{slug === "ai-essentials" ? "A helpful assistant. Not a source of truth." : "Human judgment makes AI better."}</h2><p className="section-copy leading-relaxed">{track.lesson}</p><div className="flex flex-wrap gap-2">{track.skills.map(skill => <Badge key={skill} variant="secondary">{skill}</Badge>)}</div><Button disabled={busy} onClick={() => void act("learn")}>Continue to Practice<ArrowRight /></Button></section>}
      {stage === 1 && <section className="space-y-5"><p className="eyebrow">Practice</p><QuestionView key={`${slug}-practice`} question={track.practice as Question} value={choice} onChange={value => { setChoice(value); setFeedback(""); setPracticeReady(false); }} name="practice" disabled={busy || practiceReady} /><Button disabled={busy || choice === null || practiceReady} onClick={() => void act("practice")}>{busy ? "Saving…" : "Check answer"}<Check /></Button>{practiceReady && <Button onClick={() => { setStage(2); setFeedback(""); setAnswers({}); setResult(null); setChoice(null); }}>Continue to Assessment<ArrowRight /></Button>}</section>}
      {stage === 2 && <section className="space-y-6"><div><p className="eyebrow">Assess</p><h2 className="text-2xl font-semibold mt-2">Two questions. Your judgment.</h2><p className="section-copy text-sm mt-2">Both answers must be correct. Results appear after submission.</p></div>{questions.map((question, index) => <div key={index} className="border-b border-border pb-6"><p className="text-xs text-muted-foreground mb-3">Question {index + 1} of 2</p><QuestionView question={question} value={answers[index] ?? null} onChange={value => setAnswers(previous => ({ ...previous, [index]: value }))} name={`assessment-${index}`} disabled={!!result} /></div>)}{result && !result.passed ? <div role="status" className="space-y-3"><p className="text-lg font-semibold">{result.score}% · More practice required</p><Button variant="outline" onClick={() => { setResult(null); setAnswers({}); setFeedback(""); }}><RotateCcw />Retry assessment</Button></div> : <Button disabled={busy || answers[0] === undefined || answers[1] === undefined} onClick={() => void act("assess")}>{busy ? "Saving…" : "Submit assessment"}<ArrowRight /></Button>}</section>}
    </>}
    {feedback && stage !== 3 && <p role="status" className="border-l-2 border-primary bg-secondary p-4 text-sm">{feedback}</p>}
    {error && <p role="alert" className="text-destructive">{error}</p>}
    {stage === 3 && <Button variant="outline" onClick={() => { setStage(0); setChoice(null); setAnswers({}); setResult(null); setFeedback(""); setError(""); setPracticeReady(false); }}><RotateCcw />Practice again</Button>}
  </div>;
}
function QuestionView({ question, value, onChange, name, disabled = false }: { question: Question; value: number | null; onChange: (value: number) => void; name: string; disabled?: boolean }) {
  return <div className="space-y-4"><p className="font-medium">{question.prompt}</p>{question.responseA && <div className="grid gap-4 sm:grid-cols-2">{[question.responseA, question.responseB].map((response, i) => <article key={i} className="rounded-lg border border-border bg-card p-4"><p className="text-xs text-muted-foreground mb-2">Response {i === 0 ? "A" : "B"}</p><p className="text-sm">{response}</p></article>)}</div>}<RadioGroup value={value === null ? "" : String(value)} onValueChange={v => onChange(Number(v))} disabled={disabled} aria-label={question.prompt}>{question.options.map((option, index) => <label key={index} htmlFor={`${name}-${index}`} className="flex gap-3 items-start rounded-lg border border-border p-4 cursor-pointer text-sm"><RadioGroupItem id={`${name}-${index}`} value={String(index)} className="mt-0.5 shrink-0" /><span>{option}</span></label>)}</RadioGroup></div>;
}