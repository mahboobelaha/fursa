import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/metadata";
import { ProjectForm } from "@/components/employer/project-form";
export const Route = createFileRoute("/_authenticated/employer/projects/new")({
  head: () =>
    pageHead(
      "Create paid project",
      "Create a Fursa project draft with evaluation tasks, requirements and agreed compensation.",
    ),
  component: NewProject,
});
function NewProject() {
  return (
    <div className="py-9 space-y-8">
      <header>
        <p className="eyebrow">Projects</p>
        <h1 className="section-title mt-2">Create a project</h1>
      </header>
      <ProjectForm />
    </div>
  );
}
