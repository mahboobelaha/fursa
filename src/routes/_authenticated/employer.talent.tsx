import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState, Suspense } from "react";
import { ShieldCheck, Award } from "lucide-react";
import { employerProjectsQuery, talentQuery, organizationQuery } from "@/lib/employer-query";
import { pageHead } from "@/lib/metadata";
import { Badge } from "@/components/ui/badge";
export const Route = createFileRoute("/_authenticated/employer/talent")({
  head: () =>
    pageHead(
      "Qualified talent",
      "Discover DCF-verified workers eligible for your Fursa projects without exposing private identity.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(employerProjectsQuery),
  component: Talent,
});
function Talent() {
  const { data: projects } = useSuspenseQuery(employerProjectsQuery);
  const { data: org } = useSuspenseQuery(organizationQuery);
  const [id, setId] = useState("");
  return (
    <div className="py-9 space-y-7">
      <header>
        <p className="eyebrow">Talent</p>
        <h1 className="section-title mt-2">Verified ability.</h1>
      </header>
      {org.verification?.verification_status !== "verified" ? (
        <p className="text-sm text-muted-foreground">
          DCF approval is required to discover workers.{" "}
          <Link to="/employer/organization" className="text-primary underline">
            View your organization
          </Link>
        </p>
      ) : (
        <>
          <label className="text-sm font-medium block" htmlFor="talent-project">
            Eligible for project
          </label>
          <select
            id="talent-project"
            value={id}
            onChange={(e) => setId(e.target.value)}
            className="w-full max-w-lg border border-input bg-background rounded-md p-3 text-sm"
          >
            <option value="">Select a project</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title} · {p.is_demo ? "Demo" : "Production"}
              </option>
            ))}
          </select>
          {!projects.length && (
            <Link to="/employer/projects/new" className="text-primary underline text-sm">
              Create a project first
            </Link>
          )}
          {id && (
            <Suspense fallback={<p role="status">Finding eligible workers…</p>}>
              <TalentResults key={id} id={id} />
            </Suspense>
          )}
        </>
      )}
    </div>
  );
}
function TalentResults({ id }: { id: string }) {
  const { data } = useSuspenseQuery(talentQuery(id));
  return (
    <section className="space-y-4">
      <h2 className="font-semibold">
        {data.length} eligible worker{data.length !== 1 ? "s" : ""}
      </h2>
      {!data.length && (
        <p className="text-sm text-muted-foreground">No workers meet every requirement yet.</p>
      )}
      <div className="grid sm:grid-cols-2 gap-4">
        {data.map((w, i) => (
          <article key={i} className="rounded-lg border border-border bg-card p-5 space-y-3">
            <h3 className="text-xl font-semibold">{w.name}</h3>
            {w.verified && (
              <p className="flex gap-1.5 items-center text-sm text-primary">
                <ShieldCheck size={16} />
                Verified by {w.organization}
              </p>
            )}
            <p className="text-sm text-muted-foreground">
              {w.languages.join(", ")} · {w.availability}
            </p>
            <div className="flex flex-wrap gap-2">
              {w.skills.map((s: string) => (
                <Badge variant="secondary" key={s}>
                  {s}
                </Badge>
              ))}
            </div>
            {w.credentials.map(
              (c: { slug: string; title: string; score: number; isDemo: boolean }) => (
                <div className="border-t border-border pt-3 text-sm" key={c.slug}>
                  <p className="flex gap-2 items-start">
                    <Award size={16} className="text-primary shrink-0" />
                    {c.title}
                  </p>
                  <p className="text-muted-foreground mt-1">
                    {c.isDemo ? "Demo assessment" : "Qualification"}: {c.score}%
                  </p>
                </div>
              ),
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
