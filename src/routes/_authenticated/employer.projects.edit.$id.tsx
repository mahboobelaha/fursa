import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { employerProjectQuery } from "@/lib/employer-query";
import { projectSchema } from "@/lib/employer-rules";
import { ProjectForm } from "@/components/employer/project-form";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/_authenticated/employer/projects/edit/$id")({
  head: () =>
    pageHead(
      "Edit project draft",
      "Edit your unpublished Fursa project and its task instructions.",
    ),
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(employerProjectQuery(params.id)),
  component: EditProject,
});
function EditProject() {
  const { id } = Route.useParams();
  const { data: p } = useSuspenseQuery(employerProjectQuery(id));
  if (p.status !== "draft")
    return (
      <p className="py-10 text-muted-foreground">Published project terms cannot be changed.</p>
    );
  const project = projectSchema.parse({
    ...p,
    required_credential_slug: p.required_credential_slug ?? "",
    required_language: p.required_language ?? "",
    submission_deadline: p.submission_deadline ?? "",
  });
  return (
    <div className="py-9 space-y-8">
      <h1 className="section-title">Edit project draft</h1>
      <ProjectForm key={id} project={project} />
    </div>
  );
}
