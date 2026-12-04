import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, Award, Check, Clock, Lock } from "lucide-react";
import { trainingQuery } from "@/lib/training-query";
import { pageHead } from "@/lib/metadata";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { currentTrainingModule } from "@/lib/dashboard-training";
import { AwardSeal } from "@/components/award-seal";

export const Route = createFileRoute("/_authenticated/worker/training/")({
  head: () => pageHead("Training", "AI Evaluation Specialist: professional training and work simulation."),
  loader: ({ context }) => context.queryClient.ensureQueryData(trainingQuery),
  component: TrainingPage,
});

function TrainingPage() {
  const { data } = useSuspenseQuery(trainingQuery);
  const { pathway: p, modules, progress, nextLessonSlug } = data;
  const current = currentTrainingModule(modules, progress.perModule);
  return (
    <div className="py-10 space-y-10">
      <header className="grid gap-8 lg:grid-cols-[1fr_20rem]">
        <div>
          <p className="eyebrow">Training pathway</p>
          <h1 className="section-title mt-3">{p.title}</h1>
          <p className="section-copy mt-3 max-w-2xl">{p.description}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            {nextLessonSlug && (
              <Button asChild><Link to="/worker/training/$lesson" params={{ lesson: nextLessonSlug }}>{progress.overall === 0 ? "Start Training" : "Continue Training"} <ArrowRight /></Link></Button>
            )}
          </div>
        </div>
        <aside className="rounded-lg border border-border bg-card p-5 space-y-4">
          <div>
            <p className="text-xs text-muted-foreground">Overall progress</p>
            <p className="text-3xl font-semibold mt-1">{progress.overall}%</p>
            <div className="mt-2 h-2 rounded-full bg-secondary"><div className="h-2 rounded-full bg-primary" style={{ width: `${progress.overall}%` }} /></div>
          </div>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div><dt className="text-muted-foreground text-xs">Current module</dt><dd className="font-medium">{current ? `Module ${current.position} of ${modules.length}` : "Training complete"}</dd></div>
            <div><dt className="text-muted-foreground text-xs">Estimated duration</dt><dd className="font-medium flex items-center gap-1"><Clock size={14} />{p.estimated_duration}</dd></div>
            <div><dt className="text-muted-foreground text-xs">Modules completed</dt><dd className="font-medium">{progress.modulesCompleted}</dd></div>
            <div><dt className="text-muted-foreground text-xs">Modules remaining</dt><dd className="font-medium">{progress.modulesRemaining}</dd></div>
          </dl>
          <div className="flex gap-2 border-t border-border pt-4 text-sm">
            <Award size={18} className="text-primary shrink-0" />
            <div><p className="text-xs text-muted-foreground">Eventual credential</p><p className="font-medium">{p.credential_title}</p></div>
          </div>
        </aside>
      </header>

      <section className="rounded-lg border border-border bg-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-semibold">Evaluation practice & final qualification</h2>
          <p className="section-copy text-sm mt-1">{current ? `Your current module: Module ${current.position}, ${current.title}. ` : "Your training is complete. "}Apply the rubric in evaluation practice, then take the final qualification when eligible.</p>
        </div>
        <Button asChild variant="outline"><Link to="/worker/practice">Open practice <ArrowRight /></Link></Button>
      </section>

      <section>
        <h2 className="font-semibold text-lg">Modules</h2>
        <ol className="mt-4 space-y-3">
          {modules.map((m) => {
            const mp = progress.perModule.find((x) => x.id === m.id);
            return (
              <li key={m.id} className={`rounded-lg border border-border p-5 bg-card ${m.is_available ? "" : "opacity-70"}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-muted-foreground">Module {m.position}</p>
                    <h3 className="font-medium mt-1">{m.title}</h3>
                    <p className="section-copy text-sm mt-1">{m.description}</p>
                  </div>
                  {m.is_available
                    ? (mp?.complete ? <Link to="/worker/credentials" hash={`badge-module-${m.position}`} className="award-link"><AwardSeal className="award-seal-sm" /><span>Badge earned</span></Link> : <Badge>{`${mp?.pct ?? 0}%`}</Badge>)
                    : <Badge variant="secondary" className="gap-1"><Lock size={12} />Locked</Badge>}
                </div>
                {m.is_available && (
                  <ul className="mt-4 divide-y divide-border border-t border-border">
                    {m.lessons.map((l) => (
                      <li key={l.id}>
                        <Link to="/worker/training/$lesson" params={{ lesson: l.slug }} className="flex items-center gap-3 py-3 text-sm hover:text-primary">
                          <span className={`grid h-6 w-6 place-items-center rounded-full text-xs ${l.completed ? "bg-primary text-primary-foreground" : "bg-secondary"}`}>{l.completed ? <Check size={12} /> : l.position}</span>
                          <span className="flex-1">{l.title}<span className="block text-xs text-muted-foreground">{l.summary}</span></span>
                          <ArrowRight size={14} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      <section className="rounded-lg border border-border p-6">
        <h2 className="font-semibold text-lg">What this pathway can prepare you for</h2>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2 text-sm">
          {p.prepares_for.map((x) => <li key={x} className="flex items-center gap-2"><Check size={14} className="text-primary" />{x}</li>)}
        </ul>
      </section>
    </div>
  );
}
