import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { assignmentQuery } from "@/lib/work-query";
import { submitAssignment, submitTaskResponse } from "@/lib/work.functions";
import { ASSIGNMENT_LABEL } from "@/lib/opportunity-requirements";
import { EvaluationWorkspace } from "@/components/evaluation-workspace";
import { pageHead } from "@/lib/metadata";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_authenticated/worker/work/$assignment")({
  head: () => pageHead("Project work", "Complete your assigned evaluation tasks."),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(assignmentQuery(params.assignment)),
  errorComponent: ({ error }) => <p role="alert" className="py-10">{String(error instanceof Error ? error.message : error)}</p>,
  component: Work,
});

function Work() {
  const { assignment } = Route.useParams();
  const q = assignmentQuery(assignment);
  const { data: a } = useSuspenseQuery(q);
  const qc = useQueryClient();
  const saveTask = useServerFn(submitTaskResponse);
  const submitAll = useServerFn(submitAssignment);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const total = a.tasks.length;
  const done = a.tasks.filter((t) => t.done).length;
  const next = a.tasks.find((t) => !t.done);
  const open = a.status === "accepted" || a.status === "in_progress";

  if (!open) return (
    <div className="py-16 max-w-xl">
      <CheckCircle2 className="text-primary" size={32} strokeWidth={1.5} />
      <h1 className="section-title mt-4">{ASSIGNMENT_LABEL[a.status]}</h1>
      <p className="section-copy mt-3">Your work has been submitted. Payment will become available after the project is reviewed and approved.</p>
      <p className="text-sm text-muted-foreground mt-4">{a.opportunity?.title} · Tasks completed: {done}/{total} · {a.opportunity?.payment_sats.toLocaleString()} sats</p>
      <Button className="mt-6" asChild><Link to="/worker/work">Go to My Work</Link></Button>
    </div>
  );

  if (!next) {
    const onSubmit = async () => {
      setBusy(true); setErr("");
      try { await submitAll({ data: { assignmentId: a.id } }); await qc.invalidateQueries(); }
      catch (e) { setErr(e instanceof Error ? e.message : "Could not submit."); } finally { setBusy(false); }
    };
    return (
      <div className="py-16 max-w-xl">
        <h1 className="section-title">Ready to submit?</h1>
        <dl className="mt-6 space-y-2 rounded-lg border border-border p-5 text-sm">
          <div className="flex justify-between"><dt className="text-muted-foreground">Tasks completed</dt><dd className="font-medium">{done}/{total}</dd></div>
          <div className="flex justify-between"><dt className="text-muted-foreground">Project</dt><dd className="font-medium">{a.opportunity?.title}</dd></div>
          <div className="flex justify-between"><dt className="text-muted-foreground">Payment upon approval</dt><dd className="font-medium">{a.opportunity?.payment_sats.toLocaleString()} sats</dd></div>
        </dl>
        {err && <p className="text-sm text-destructive mt-4">{err}</p>}
        <Button className="mt-6" onClick={onSubmit} disabled={busy}>{busy ? "Submitting…" : "Submit Work"}</Button>
      </div>
    );
  }

  return (
    <div className="py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">{a.opportunity?.title}</p>
        <Badge variant="secondary">Task {done + 1} of {total}</Badge>
      </div>
      <div className="h-1.5 rounded-full bg-secondary"><div className="h-1.5 rounded-full bg-primary" style={{ width: `${(done / total) * 100}%` }} /></div>
      <EvaluationWorkspace
        key={next.id}
        label="Project task · submissions are final"
        task={{ ...next, shownA: next.response_a, shownB: next.response_b, flipped: false }}
        onSubmit={async (s) => {
          await saveTask({ data: { assignmentId: a.id, taskId: next.id, choice: s.choice, dimensions: s.dimensions, explanation: s.explanation } });
          await qc.invalidateQueries({ queryKey: q.queryKey });
        }}
      />
    </div>
  );
}
