import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Plus, ArrowRight } from "lucide-react";
import { employerProjectsQuery } from "@/lib/employer-query";
import { pageHead } from "@/lib/metadata";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
export const Route = createFileRoute("/_authenticated/employer/projects/")({
  head: () =>
    pageHead(
      "My projects",
      "Draft, publish and manage paid Fursa projects and participating workers.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(employerProjectsQuery),
  component: Projects,
});
function Projects() {
  const { data } = useSuspenseQuery(employerProjectsQuery);
  return (
    <div className="py-9 space-y-7">
      <header className="flex flex-wrap justify-between items-center gap-4">
        <h1 className="section-title">Your projects</h1>
        <Button asChild>
          <Link to="/employer/projects/new">
            <Plus />
            Create Project
          </Link>
        </Button>
      </header>
      {!data.length && <p className="py-10 text-muted-foreground">No projects yet.</p>}
      <div className="divide-y divide-border border-y border-border">
        {data.map((p) => (
          <article key={p.id} className="py-6 flex flex-wrap gap-4 justify-between items-center">
            <div className="space-y-2">
              <p className="text-lg font-semibold">{p.title}</p>
              <div className="flex flex-wrap gap-2">
                <Badge variant={p.status === "open" ? "default" : "secondary"}>
                  {p.status === "open" ? "Published" : p.status}
                </Badge>
                <Badge variant="outline">{p.is_demo ? "Demonstration" : "Production"}</Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                {p.participants}/{p.assignment_capacity} assignments · {p.task_count} tasks ·{" "}
                {p.payment_sats.toLocaleString()} sats per assignment
              </p>
            </div>
            <Button asChild variant="outline">
              <Link to="/employer/projects/$id" params={{ id: p.id }}>
                Open project
                <ArrowRight />
              </Link>
            </Button>
          </article>
        ))}
      </div>
    </div>
  );
}
