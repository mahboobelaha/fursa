import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { practiceOverviewQuery, practiceTaskQuery } from "@/lib/evaluation-query";
import { submitPracticeEvaluation } from "@/lib/evaluation.functions";
import { dimensionLabel, PREFERENCES } from "@/lib/evaluation-scoring";
import { EvaluationWorkspace } from "@/components/evaluation-workspace";
import { pageHead } from "@/lib/metadata";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/worker/practice/$task")({
  head: () => pageHead("Evaluation task", "Practice comparing AI responses with the Fursa evaluation rubric."),
  loader: async ({ context, params }) => {
    const t = await context.queryClient.ensureQueryData(practiceTaskQuery(params.task));
    if (!t) throw notFound();
  },
  component: PracticeTask,
});

type Result = Awaited<ReturnType<typeof submitPracticeEvaluation>>;

function PracticeTask() {
  const { task } = Route.useParams();
  return <PracticeTaskBody key={task} />;
}

function PracticeTaskBody() {
  const { task: slug } = Route.useParams();
  const { data: t } = useSuspenseQuery(practiceTaskQuery(slug));
  const submit = useServerFn(submitPracticeEvaluation);
  const qc = useQueryClient();
  const [result, setResult] = useState<Result | null>(null);
  const [round, setRound] = useState(0);
  if (!t) return null;
  const prefLabel = (v: string) => PREFERENCES.find((p) => p.value === v)?.label ?? v;
  return (
    <div className="py-8 space-y-6">
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <Link to="/worker/practice" className="hover:text-foreground">← Practice set</Link>
        <span>Task {t.index} of {t.total}</span>
      </div>
      <div className="h-1.5 rounded-full bg-secondary"><div className="h-1.5 rounded-full bg-primary" style={{ width: `${(t.index / Math.max(t.total, 1)) * 100}%` }} /></div>
      <EvaluationWorkspace key={`${t.id}-${round}`} task={t} label="Practice mode" locked={!!result}
        onSubmit={async (s) => {
          const r = await submit({ data: { taskId: t.id, flipped: t.flipped, ...s } });
          setResult(r);
          qc.invalidateQueries({ queryKey: practiceOverviewQuery.queryKey });
        }} />
      {result && (
        <section aria-live="polite" className={`rounded-lg border p-5 space-y-4 ${result.preferenceCorrect ? "border-primary bg-primary/5" : "border-border bg-secondary/40"}`}>
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-xl font-semibold">{result.preferenceCorrect ? "Correct evaluation" : "Not quite"}</h2>
            <span className="text-sm">Quality score <strong>{result.score}%</strong></span>
          </div>
          <p className="text-sm">Reference judgment: <strong>{prefLabel(result.expectedShown)}</strong></p>
          <div className="grid gap-4 sm:grid-cols-3 text-sm">
            <div><h3 className="font-medium">You identified</h3><ul className="mt-1 text-muted-foreground">{result.identified.length ? result.identified.map((d) => <li key={d}>{dimensionLabel(d)}</li>) : <li>None yet</li>}</ul></div>
            <div><h3 className="font-medium">You missed</h3><ul className="mt-1 text-muted-foreground">{result.missed.length ? result.missed.map((d) => <li key={d}>{dimensionLabel(d)}</li>) : <li>Nothing</li>}</ul></div>
            {result.extra.length > 0 && <div><h3 className="font-medium">Not central here</h3><ul className="mt-1 text-muted-foreground">{result.extra.map((d) => <li key={d}>{dimensionLabel(d)}</li>)}</ul></div>}
          </div>
          <div><h3 className="font-medium text-sm">Expert explanation</h3><p className="mt-1 text-sm leading-relaxed">{result.explanation}</p></div>
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" onClick={() => { setResult(null); setRound(round + 1); }}>Review task</Button>
            {t.nextSlug
              ? <Button asChild><Link to="/worker/practice/$task" params={{ task: t.nextSlug }}>Continue</Link></Button>
              : <Button asChild><Link to="/worker/practice">Continue</Link></Button>}
          </div>
        </section>
      )}
    </div>
  );
}
