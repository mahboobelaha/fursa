import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { checkpointQuery, practiceOverviewQuery } from "@/lib/evaluation-query";
import { submitCheckpointResponse } from "@/lib/evaluation.functions";
import { PASS_THRESHOLD } from "@/lib/evaluation-scoring";
import { EvaluationWorkspace } from "@/components/evaluation-workspace";
import { pageHead } from "@/lib/metadata";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/worker/checkpoint/$session")({
  head: () => pageHead("Final qualification", "Unseen, uncoached qualification for Fursa Certified — AI Evaluation Specialist."),
  loader: async ({ context, params }) => {
    const c = await context.queryClient.ensureQueryData(checkpointQuery(params.session));
    if (!c) throw notFound();
  },
  component: Checkpoint,
});

function Checkpoint() {
  const { session } = Route.useParams();
  const { data: c } = useSuspenseQuery(checkpointQuery(session));
  const submit = useServerFn(submitCheckpointResponse);
  const qc = useQueryClient();
  if (!c) return null;
  if (c.status === "completed") {
    return (
      <div className="py-10 space-y-6 max-w-3xl">
        <p className="eyebrow">Final Qualification · AI Evaluation Specialist</p>
        <h1 className="section-title">{c.passed ? "AI Evaluation Specialist — Passed ✓" : "More Practice Required"}</h1>
        <p className="text-3xl font-semibold">Qualification Score: {c.score}%</p>
        <p className="section-copy">{c.passed
          ? "You demonstrated competency against Fursa's gold-standard tasks and earned Fursa Certified — AI Evaluation Specialist."
          : `The passing score is ${PASS_THRESHOLD}%. Focus on the skill areas below, return to practice, and retake the qualification when ready — you will get a different set where possible.`}</p>
        <section className="space-y-3">
          <h2 className="font-semibold text-lg">Skill areas</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {c.skills.map((sk) => (
              <li key={sk.label} className="rounded-lg border border-border p-4 text-sm">
                <div className="flex justify-between gap-3"><span className="font-medium">{sk.label}</span><span>{sk.pct === null ? "Not assessed" : `${sk.pct}%`}</span></div>
                {sk.pct !== null && <div className="mt-2 h-1.5 rounded-full bg-secondary"><div className="h-1.5 rounded-full bg-primary" style={{ width: `${sk.pct}%` }} /></div>}
              </li>
            ))}
          </ul>
        </section>
        <section className="space-y-2">
          <h2 className="font-semibold text-lg">Recommended practice</h2>
          {c.recommendations.length
            ? <ul className="list-disc pl-5 text-sm space-y-1">{c.recommendations.map((r) => <li key={r}>{r}</li>)}</ul>
            : <p className="text-sm text-muted-foreground">Strong across all skill areas. Keep your skills sharp with occasional practice.</p>}
          <p className="text-xs text-muted-foreground">Individual qualification answers are kept confidential so the qualification stays fair for retakes.</p>
        </section>
        <Button asChild><Link to="/worker/practice">Back to practice</Link></Button>
      </div>
    );
  }
  if (!c.task) return <p className="py-10">Finishing your checkpoint…</p>;
  const task = c.task;
  return (
    <div className="py-8 space-y-6">
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>Qualification mode · no feedback or retries until the end</span><span>Task {c.index} of {c.total}</span>
      </div>
      <div className="h-1.5 rounded-full bg-secondary"><div className="h-1.5 rounded-full bg-primary" style={{ width: `${((c.index - 1) / c.total) * 100}%` }} /></div>
      <EvaluationWorkspace key={task.id} task={task} label="Final Qualification"
        onSubmit={async (s) => {
          await submit({ data: { sessionId: session, taskId: task.id, flipped: task.flipped, ...s } });
          await qc.invalidateQueries({ queryKey: checkpointQuery(session).queryKey });
          qc.invalidateQueries({ queryKey: practiceOverviewQuery.queryKey });
        }} />
    </div>
  );
}
