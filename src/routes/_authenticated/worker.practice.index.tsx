import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { ArrowRight, Check, Lock } from "lucide-react";
import { practiceOverviewQuery } from "@/lib/evaluation-query";
import { startCheckpoint } from "@/lib/evaluation.functions";
import { PASS_THRESHOLD } from "@/lib/evaluation-scoring";
import { pageHead } from "@/lib/metadata";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { trainingQuery } from "@/lib/training-query";
import { currentTrainingModule } from "@/lib/dashboard-training";

export const Route = createFileRoute("/_authenticated/worker/practice/")({
  head: () => pageHead("Evaluation practice", "Practice professional AI evaluation and take the final qualification."),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(practiceOverviewQuery), context.queryClient.ensureQueryData(trainingQuery)]),
  component: PracticePage,
});

const TYPE: Record<string, string> = { factual_accuracy: "Factual accuracy", instruction_following: "Instruction following", reasoning: "Reasoning", context: "Context", safety: "Safety", both_flawed: "Both flawed", relevance: "Relevance" };

function PracticePage() {
  const { data } = useSuspenseQuery(practiceOverviewQuery);
  const { data: training } = useSuspenseQuery(trainingQuery);
  const current = currentTrainingModule(training.modules, training.progress.perModule);
  const start = useServerFn(startCheckpoint);
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const next = data.tasks.find((t) => t.bestScore === null) ?? data.tasks[0];
  const begin = async () => {
    setBusy(true); setError("");
    try { const r = await start(); navigate({ to: "/worker/checkpoint/$session", params: { session: r.sessionId } }); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to start."); setBusy(false); }
  };
  return (
    <div className="py-10 space-y-8">
      <header className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div>
          <p className="eyebrow">{current ? `Module ${current.position} · Practice` : "Evaluation practice"}</p>
          <h1 className="section-title mt-3">Evaluation practice</h1>
          <p className="section-copy mt-3 max-w-2xl">Compare two AI responses against the rubric, choose the better one and justify your judgment. You get coaching feedback after each task.</p>
          {next && <Button asChild className="mt-5"><Link to="/worker/practice/$task" params={{ task: next.slug }}>{data.completed === 0 ? "Start practice" : "Continue practice"} <ArrowRight /></Link></Button>}
        </div>
        <aside className="rounded-lg border border-border bg-card p-5 space-y-3 text-sm">
          <h2 className="font-semibold">Evaluation Skills</h2>
          {data.skills.map((s) => (
            <div key={s.label} className="flex justify-between"><span className="text-muted-foreground">{s.label}</span><span className="font-medium">{s.pct === null ? "Not available" : `${s.pct}%`}</span></div>
          ))}
          <div className="border-t border-border pt-3 flex justify-between"><span className="text-muted-foreground">Practice tasks completed</span><span className="font-medium">{data.attemptsCount}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Average quality</span><span className="font-medium">{data.attemptsCount ? `${data.averageQuality}%` : "Not available"}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Qualification score</span><span className="font-medium">{data.latestCheckpoint ? `${data.latestCheckpoint.score}%` : "Not available"}</span></div>
          <p className="text-xs text-muted-foreground">Private to you and Fursa. Employers never see your training mistakes.</p>
        </aside>
      </header>

      <section>
        <h2 className="font-semibold">Practice set · {data.completed} of {data.total} completed</h2>
        <ol className="mt-3 divide-y divide-border rounded-lg border border-border">
          {data.tasks.map((t, i) => (
            <li key={t.id}>
              <Link to="/worker/practice/$task" params={{ task: t.slug }} className="flex items-center gap-3 p-4 text-sm hover:bg-secondary/50">
                <span className={`grid h-7 w-7 place-items-center rounded-full text-xs ${t.bestScore !== null ? "bg-primary text-primary-foreground" : "bg-secondary"}`}>{t.bestScore !== null ? <Check size={14} /> : i + 1}</span>
                <span className="flex-1">Task {i + 1} · {TYPE[t.task_type] ?? t.task_type}</span>
                <Badge variant="secondary" className="capitalize">{t.difficulty}</Badge>
                {t.bestScore !== null && <span className="w-12 text-right font-medium">{t.bestScore}%</span>}
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section className="rounded-lg border border-border p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-semibold text-lg">Final Qualification</h2>
            <p className="section-copy text-sm mt-1">5 unseen tasks, randomised order, no feedback or retries until the end. Pass at {PASS_THRESHOLD}% to earn Fursa Certified: AI Evaluation Specialist. Completing lessons alone does not issue the credential.</p>
          </div>
          {data.credential ? <Badge>{data.credential.title}</Badge> : data.passed ? <Badge>Passed</Badge> : !data.checkpointUnlocked && <Badge variant="secondary" className="gap-1"><Lock size={12} />Locked</Badge>}
        </div>
        {data.latestCheckpoint && <p className="mt-3 text-sm">Latest qualification score: <strong>{data.latestCheckpoint.score}%</strong> {data.latestCheckpoint.passed ? "· Passed" : "· More practice required"}</p>}
        <div className="mt-4">
          {data.inProgressSession
            ? <Button asChild><Link to="/worker/checkpoint/$session" params={{ session: data.inProgressSession }}>Resume qualification <ArrowRight /></Link></Button>
            : data.checkpointUnlocked
              ? <Button onClick={begin} disabled={busy}>{busy ? "Preparing…" : data.latestCheckpoint ? "Retake qualification" : "Begin qualification"}</Button>
              : <p className="text-sm text-muted-foreground">Complete all {data.total} practice tasks to unlock.</p>}
          {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
        </div>
      </section>
    </div>
  );
}
