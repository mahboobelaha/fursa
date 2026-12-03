import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Check, X } from "lucide-react";
import { opportunityQuery } from "@/lib/work-query";
import { acceptProject } from "@/lib/work.functions";
import { ASSIGNMENT_LABEL } from "@/lib/opportunity-requirements";
import { pageHead } from "@/lib/metadata";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/worker/opportunities/$slug")({
  head: () => pageHead("Project details", "Project scope, requirements and payment."),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(opportunityQuery(params.slug)),
  errorComponent: ({ error }) => <p role="alert" className="py-10">{String(error instanceof Error ? error.message : error)}</p>,
  component: Detail,
});

function Detail() {
  const { slug } = Route.useParams();
  const { data: o } = useSuspenseQuery(opportunityQuery(slug));
  const accept = useServerFn(acceptProject);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const onAccept = async () => {
    setBusy(true); setErr("");
    try {
      const r = await accept({ data: { opportunityId: o.id } });
      await qc.invalidateQueries();
      navigate({ to: "/worker/work/$assignment", params: { assignment: r.assignmentId } });
    } catch (e) { setErr(e instanceof Error ? e.message : "Could not accept."); setBusy(false); }
  };
  return (
    <div className="py-10 space-y-8 max-w-3xl">
      <Link to="/worker/opportunities" className="text-sm text-muted-foreground">← Opportunities</Link>
      <header>
        {o.is_demo && <Badge variant="secondary" className="mb-3">Demonstration project</Badge>}
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="section-title">{o.title}</h1>
          <Badge variant="secondary">{o.assignment ? ASSIGNMENT_LABEL[o.assignment.status as keyof typeof ASSIGNMENT_LABEL] : "Open"}</Badge>
        </div>
        <p className="section-copy mt-3">{o.description}</p>
      </header>
      <dl className="grid gap-4 sm:grid-cols-3 rounded-lg border border-border p-5 text-sm">
        <div><dt className="text-muted-foreground">Number of tasks</dt><dd className="font-medium">{o.task_count}</dd></div>
        <div><dt className="text-muted-foreground">Estimated time</dt><dd className="font-medium">{o.estimated_time}</dd></div>
        <div><dt className="text-muted-foreground">Payment</dt><dd className="font-medium">{o.payment_sats.toLocaleString()} sats</dd></div>
        <div><dt className="text-muted-foreground">Available assignments</dt><dd>{o.remaining} of {o.assignment_capacity}</dd></div>
        {o.submission_deadline && <div><dt className="text-muted-foreground">Submission deadline</dt><dd>{new Date(o.submission_deadline).toLocaleString()}</dd></div>}
      </dl>
      <section><h2 className="font-semibold">Required skills</h2><div className="mt-2 flex flex-wrap gap-2">{o.required_skills.map((s: string) => <Badge key={s} variant="outline">{s}</Badge>)}</div></section>
      <section><h2 className="font-semibold">Evaluation criteria</h2><div className="mt-2 flex flex-wrap gap-2">{o.evaluation_criteria.map((s: string) => <Badge key={s} variant="secondary">{s}</Badge>)}</div></section>
      <section>
        <h2 className="font-semibold">Qualification requirements</h2>
        <p className="text-sm mt-1">You meet {o.check.met} of {o.check.total} requirements.</p>
        <ul className="mt-2 space-y-1 text-sm">
          {o.check.requirements.map((r) => <li key={r.key} className="flex items-center gap-2">{r.met ? <Check size={14} className="text-primary" /> : <X size={14} className="text-muted-foreground" />}{r.label}</li>)}
        </ul>
      </section>
      {err && <p className="text-sm text-destructive">{err}</p>}
      {o.assignment ? (
        <Button asChild><Link to="/worker/work/$assignment" params={{ assignment: o.assignment.id }}>Open my work</Link></Button>
      ) : o.check.qualifies ? (
        <Button onClick={onAccept} disabled={busy || o.remaining === 0 || (o.submission_deadline !== null && Date.parse(o.submission_deadline) <= Date.now())}>{busy ? "Accepting…" : o.remaining === 0 ? "All assignments taken" : o.submission_deadline && Date.parse(o.submission_deadline) <= Date.now() ? "Deadline passed" : "Accept Project"}</Button>
      ) : (
        <p className="text-sm text-muted-foreground">{o.is_demo ? "Locked — Complete the demo assessment and DCF verification to qualify." : "Locked — Complete your AI Evaluation Specialist certification to qualify."}</p>
      )}
    </div>
  );
}
