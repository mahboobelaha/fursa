import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Send, Pencil, Users } from "lucide-react";
import { toast } from "sonner";
import { employerProjectQuery, organizationQuery } from "@/lib/employer-query";
import { publishEmployerProject } from "@/lib/employer.functions";
import { pageHead } from "@/lib/metadata";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ASSIGNMENT_LABEL, type AssignmentStatus } from "@/lib/opportunity-requirements";
export const Route = createFileRoute("/_authenticated/employer/projects/$id")({
  head: () =>
    pageHead(
      "Project preview & assignments",
      "Preview Fursa project tasks, publish your approved project and track worker assignments.",
    ),
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(employerProjectQuery(params.id)),
  component: Project,
});
function Project() {
  const { id } = Route.useParams();
  return <ProjectBody key={id} />;
}
function ProjectBody() {
  const { id } = Route.useParams();
  const { data: p } = useSuspenseQuery(employerProjectQuery(id));
  const { data: org } = useSuspenseQuery(organizationQuery);
  const publish = useServerFn(publishEmployerProject);
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function send() {
    setBusy(true);
    setError("");
    try {
      await publish({ data: { id } });
      await qc.invalidateQueries();
      toast.success("Project published to worker Opportunities.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not publish.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="py-9 space-y-8">
      <Link to="/employer/projects" className="text-sm text-muted-foreground">
        ← Projects
      </Link>
      <header className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <Badge>
            {p.status === "draft" ? "Draft preview" : p.status === "open" ? "Published" : "Closed"}
          </Badge>
          <Badge variant="outline">
            {p.is_demo ? "Demonstration project" : "Production project"}
          </Badge>
        </div>
        <h1 className="section-title break-words">{p.title}</h1>
        <p className="section-copy whitespace-pre-line">{p.description}</p>
      </header>
      <dl className="grid sm:grid-cols-4 grid-cols-2 gap-4 border-y border-border py-5 text-sm">
        <div>
          <dt className="text-muted-foreground">Per assignment</dt>
          <dd className="font-semibold mt-1">{p.payment_sats.toLocaleString()} sats</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Assignments</dt>
          <dd className="font-semibold mt-1">
            {p.assignments.length}/{p.assignment_capacity}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Estimated time</dt>
          <dd className="mt-1">{p.estimated_time}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Deadline</dt>
          <dd className="mt-1">
            {p.submission_deadline ? new Date(p.submission_deadline).toLocaleString() : "Not set"}
          </dd>
        </div>
      </dl>
      <section className="space-y-3">
        <h2 className="font-semibold">Requirements</h2>
        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary">DCF-verified worker</Badge>
          {p.required_credential_slug && (
            <Badge variant="outline">{p.required_credential_slug}</Badge>
          )}
          {p.required_language && <Badge variant="outline">{p.required_language}</Badge>}
          {p.required_skills.map((s: string) => (
            <Badge variant="outline" key={s}>
              {s}
            </Badge>
          ))}
        </div>
      </section>
      {p.status === "draft" && (
        <div className="space-y-3">
          <div className="flex gap-3 flex-wrap">
            <Button asChild variant="outline">
              <Link to="/employer/projects/edit/$id" params={{ id }}>
                <Pencil />
                Edit draft
              </Link>
            </Button>
            <Button
              disabled={busy || org.verification?.verification_status !== "verified"}
              onClick={() => void send()}
            >
              <Send />
              {busy ? "Publishing…" : "Publish Project"}
            </Button>
          </div>
          {org.verification?.verification_status !== "verified" && (
            <p className="text-sm text-muted-foreground">
              DCF organization approval is required to publish.
            </p>
          )}
          {error && (
            <p role="alert" className="text-destructive text-sm">
              {error}
            </p>
          )}
        </div>
      )}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold flex gap-2 items-center">
          <Users size={18} />
          Participating workers
        </h2>
        {p.assignments.length ? (
          <div className="divide-y divide-border">
            {p.assignments.map((a: { id: string; worker: string; status: AssignmentStatus }) => (
              <div className="flex flex-wrap items-center justify-between gap-3 py-4" key={a.id}>
                <p className="font-medium">{a.worker}</p>
                <Badge variant="secondary">{ASSIGNMENT_LABEL[a.status]}</Badge>
                <Button asChild variant="outline" size="sm">
                  <Link to="/employer/review/$id" params={{ id: a.id }}>
                    View assignment
                  </Link>
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            No workers have accepted this project yet.
          </p>
        )}
      </section>
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Task preview · {p.task_count} tasks</h2>
        <p className="text-sm whitespace-pre-line">{p.task_instructions}</p>
        {p.tasks.map(
          (
            t: {
              id: string;
              title: string;
              user_prompt: string;
              response_a: string;
              response_b: string;
            },
            i: number,
          ) => (
            <article key={t.id} className="border border-border rounded-lg p-5 space-y-4">
              <h3 className="font-medium">
                Task {i + 1}: {t.title}
              </h3>
              <p className="text-sm whitespace-pre-line">{t.user_prompt}</p>
              <div className="grid sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="font-medium text-muted-foreground">Response A</p>
                  <p className="mt-2 whitespace-pre-line">{t.response_a}</p>
                </div>
                <div>
                  <p className="font-medium text-muted-foreground">Response B</p>
                  <p className="mt-2 whitespace-pre-line">{t.response_b}</p>
                </div>
              </div>
            </article>
          ),
        )}
      </section>
    </div>
  );
}
