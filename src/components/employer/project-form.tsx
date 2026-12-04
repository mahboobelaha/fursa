import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Save, Plus, Trash2 } from "lucide-react";
import { saveEmployerProject } from "@/lib/employer.functions";
import { projectSchema, type ProjectInput } from "@/lib/employer-rules";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { LANGUAGES } from "@/lib/worker-options";
const emptyTask = () => ({ title: "", user_prompt: "", response_a: "", response_b: "" });
const initial: ProjectInput = {
  id: null,
  title: "",
  description: "",
  work_category: "AI evaluation",
  required_credential_slug: "ai-evaluation-specialist",
  required_skills: [],
  required_language: "",
  assignment_capacity: 1,
  task_instructions: "",
  payment_sats: 50000,
  estimated_time: "",
  submission_deadline: "",
  is_demo: false,
  tasks: [emptyTask()],
};
export function ProjectForm({ project }: { project?: ProjectInput }) {
  const [form, setForm] = useState<ProjectInput>(project ?? initial);
  const [skills, setSkills] = useState(project?.required_skills.join(", ") ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const save = useServerFn(saveEmployerProject);
  const navigate = useNavigate();
  const qc = useQueryClient();
  function update<K extends keyof ProjectInput>(key: K, value: ProjectInput[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }
  async function submit() {
    setBusy(true);
    setError("");
    try {
      const parsed = projectSchema.parse({
        ...form,
        required_skills: skills
          .split(",")
          .map((v) => v.trim())
          .filter(Boolean),
      });
      const r = await save({ data: parsed });
      await qc.invalidateQueries({ queryKey: ["employer"] });
      await navigate({ to: "/employer/projects/$id", params: { id: r.id } });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save project.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      className="space-y-9 max-w-4xl"
    >
      <fieldset disabled={busy} className="space-y-6">
        <section className="space-y-5">
          <h2 className="text-lg font-semibold">Project details</h2>
          <div>
            <label htmlFor="project-title" className="text-sm font-medium">
              Project title
            </label>
            <Input
              id="project-title"
              value={form.title}
              onChange={(e) => update("title", e.target.value)}
              required
              className="mt-2"
            />
          </div>
          <div>
            <label htmlFor="project-description" className="text-sm font-medium">
              Project description
            </label>
            <Textarea
              id="project-description"
              value={form.description}
              onChange={(e) => update("description", e.target.value)}
              required
              className="mt-2"
              rows={4}
            />
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="category" className="text-sm font-medium">
                Work category
              </label>
              <select
                id="category"
                value={form.work_category}
                onChange={(e) => update("work_category", e.target.value)}
                className="mt-2 w-full rounded-md border border-input bg-background p-2 text-sm"
              >
                {[
                  "AI evaluation",
                  "AI safety & testing",
                  "Research & fact checking",
                  "Technical evaluation",
                ].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="credential" className="text-sm font-medium">
                Required credential
              </label>
              <select
                id="credential"
                value={form.required_credential_slug}
                onChange={(e) => update("required_credential_slug", e.target.value)}
                className="mt-2 w-full rounded-md border border-input bg-background p-2 text-sm"
              >
                <option value="">DCF verification only</option>
                <option value="ai-evaluation-specialist">
                  Fursa Certified — AI Evaluation Specialist
                </option>
                {form.is_demo && (
                  <>
                    <option value="ai-evaluation-specialist-demo">
                      AI Evaluation Specialist — Demo Credential
                    </option>
                    <option value="ai-essentials-demo">AI Essentials — Demo Badge</option>
                  </>
                )}
              </select>
            </div>
            <div>
              <label htmlFor="skills" className="text-sm font-medium">
                Required skills (comma-separated)
              </label>
              <Input
                id="skills"
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
                className="mt-2"
              />
            </div>
            <div>
              <label htmlFor="language" className="text-sm font-medium">
                Required language proficiency
              </label>
              <select
                id="language"
                value={form.required_language}
                onChange={(e) => update("required_language", e.target.value)}
                className="mt-2 w-full rounded-md border border-input bg-background p-2 text-sm"
              >
                <option value="">No language requirement</option>
                {LANGUAGES.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={form.is_demo}
              onCheckedChange={(v) => {
                update("is_demo", v === true);
                if (v !== true && form.required_credential_slug.endsWith("-demo"))
                  update("required_credential_slug", "ai-evaluation-specialist");
              }}
            />
            Demonstration project
          </label>
        </section>
        <section className="space-y-5 border-t border-border pt-6">
          <h2 className="text-lg font-semibold">Compensation & timeline</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="capacity" className="text-sm font-medium">
                Available assignments
              </label>
              <Input
                type="number"
                min={1}
                max={10000}
                id="capacity"
                value={form.assignment_capacity}
                onChange={(e) => update("assignment_capacity", Number(e.target.value))}
                required
                className="mt-2"
              />
            </div>
            <div>
              <label htmlFor="compensation" className="text-sm font-medium">
                Compensation per completed assignment (₿, whole units)
              </label>
              <Input
                type="number"
                min={1}
                max={100000000}
                id="compensation"
                value={form.payment_sats}
                onChange={(e) => update("payment_sats", Number(e.target.value))}
                required
                className="mt-2"
              />
            </div>
            <div>
              <label htmlFor="estimate" className="text-sm font-medium">
                Estimated completion time
              </label>
              <Input
                id="estimate"
                value={form.estimated_time}
                onChange={(e) => update("estimated_time", e.target.value)}
                required
                className="mt-2"
                placeholder="1–2 hours"
              />
            </div>
            <div>
              <label htmlFor="deadline" className="text-sm font-medium">
                Submission deadline
              </label>
              <Input
                type="datetime-local"
                id="deadline"
                value={
                  form.submission_deadline
                    ? new Date(
                        Date.parse(form.submission_deadline) -
                          new Date(form.submission_deadline).getTimezoneOffset() * 60000,
                      )
                        .toISOString()
                        .slice(0, 16)
                    : ""
                }
                onChange={(e) =>
                  update(
                    "submission_deadline",
                    e.target.value ? new Date(e.target.value).toISOString() : "",
                  )
                }
                className="mt-2"
              />
            </div>
          </div>
        </section>
        <section className="space-y-5 border-t border-border pt-6">
          <h2 className="text-lg font-semibold">Task instructions</h2>
          <Textarea
            aria-label="Task instructions"
            value={form.task_instructions}
            onChange={(e) => update("task_instructions", e.target.value)}
            rows={3}
            required
          />
        </section>
        <section className="space-y-5 border-t border-border pt-6">
          <div className="flex justify-between gap-3 items-center">
            <h2 className="text-lg font-semibold">Evaluation tasks ({form.tasks.length})</h2>
            <Button
              type="button"
              variant="outline"
              disabled={form.tasks.length >= 50}
              onClick={() => update("tasks", [...form.tasks, emptyTask()])}
            >
              <Plus />
              Add task
            </Button>
          </div>
          {form.tasks.map((task, index) => (
            <article key={index} className="border border-border rounded-lg p-5 space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="font-medium">Task {index + 1}</h3>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  title="Remove task"
                  aria-label={`Remove task ${index + 1}`}
                  disabled={form.tasks.length === 1}
                  onClick={() =>
                    update(
                      "tasks",
                      form.tasks.filter((_, i) => i !== index),
                    )
                  }
                >
                  <Trash2 size={16} />
                </Button>
              </div>
              {(
                [
                  ["title", "Task title"],
                  ["user_prompt", "User prompt"],
                  ["response_a", "Response A"],
                  ["response_b", "Response B"],
                ] as const
              ).map(([key, label]) => (
                <div key={key}>
                  <label className="text-sm font-medium" htmlFor={`task-${index}-${key}`}>
                    {label}
                  </label>
                  <Textarea
                    id={`task-${index}-${key}`}
                    rows={key === "title" ? 1 : 3}
                    value={task[key]}
                    required
                    className="mt-2"
                    onChange={(e) =>
                      update(
                        "tasks",
                        form.tasks.map((t, i) =>
                          i === index ? { ...t, [key]: e.target.value } : t,
                        ),
                      )
                    }
                  />
                </div>
              ))}
            </article>
          ))}
        </section>
      </fieldset>
      {error && (
        <p role="alert" className="text-sm text-destructive break-words">
          {error}
        </p>
      )}
      <Button type="submit" disabled={busy}>
        <Save />
        {busy ? "Saving…" : "Save draft & preview"}
      </Button>
    </form>
  );
}
