import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Check, Lock, X } from "lucide-react";
import type { Requirement } from "@/lib/opportunity-requirements";
import { opportunitiesQuery } from "@/lib/work-query";
import { pageHead } from "@/lib/metadata";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/worker/opportunities/")({
  head: () => pageHead("Opportunities", "Paid projects unlocked by your verified Fursa credentials."),
  loader: ({ context }) => context.queryClient.ensureQueryData(opportunitiesQuery),
  errorComponent: ({ error }) => <p role="alert" className="py-10">{String(error instanceof Error ? error.message : error)}</p>,
  component: Opportunities,
});

function Opportunities() {
  const { data } = useSuspenseQuery(opportunitiesQuery);
  return (
    <div className="py-10 space-y-6 max-w-4xl">
      <header>
        <p className="eyebrow">Opportunities</p>
        <h1 className="section-title mt-3">Paid projects</h1>
        <p className="section-copy mt-3">Projects open to you based on your verified credentials and profile.</p>
      </header>
      {data.map((o) => (
        <article key={o.id} className={`rounded-lg border p-6 bg-card ${o.check.qualifies ? "border-primary" : "border-border"}`}>
          {o.is_demo && <Badge variant="secondary" className="mb-3">Demonstration project</Badge>}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h2 className="text-xl font-semibold">{o.title}</h2>
            {o.check.qualifies ? <Badge className="gap-1"><Check size={12} />You qualify ✓</Badge> : <Badge variant="secondary" className="gap-1"><Lock size={12} />Locked</Badge>}
          </div>
          <p className="section-copy text-sm mt-2">{o.description}</p>
          <dl className="mt-4 grid grid-cols-3 gap-3 text-sm">
            <div><dt className="text-muted-foreground">Project size</dt><dd className="font-medium">{o.task_count} tasks</dd></div>
            <div><dt className="text-muted-foreground">Estimated time</dt><dd className="font-medium">{o.estimated_time}</dd></div>
            <div><dt className="text-muted-foreground">Payment</dt><dd className="font-medium">{o.payment_sats.toLocaleString()} sats</dd></div>
          </dl>
          <p className="mt-5 text-sm font-medium">You meet {o.check.met} of {o.check.total} requirements.</p>
          <ul className="mt-2 space-y-1 text-sm">
            {o.check.requirements.map((r: Requirement) => (
              <li key={r.key} className="flex items-center gap-2">
                {r.met ? <Check size={14} className="text-primary" /> : <X size={14} className="text-muted-foreground" />}
                <span className={r.met ? "" : "text-muted-foreground"}>{r.label}</span>
              </li>
            ))}
          </ul>
          {!o.check.qualifies && !o.check.requirements.find((r: Requirement) => r.key === "credential")?.met && (
            <p className="mt-4 text-sm text-muted-foreground">{o.is_demo ? "Complete the AI Evaluation Specialist demo assessment to qualify." : "Locked — Complete your AI Evaluation Specialist certification to qualify."}</p>
          )}
          <Button className="mt-5" variant={o.check.qualifies ? "default" : "outline"} asChild>
            <Link to="/worker/opportunities/$slug" params={{ slug: o.slug }}>View Project</Link>
          </Button>
        </article>
      ))}
    </div>
  );
}
