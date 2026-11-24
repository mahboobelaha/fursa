import { createFileRoute, redirect } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { pageHead } from "@/lib/metadata";
import { accountQuery } from "@/lib/account-query";
import { trainingAdminQuery } from "@/lib/evaluation-query";
import { dimensionLabel, PREFERENCES } from "@/lib/evaluation-scoring";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_authenticated/admin/training")({
  head: () => pageHead("Training performance", "Fursa admin view of worker training quality and the practice task library."),
  loader: async ({ context }) => {
    const account = await context.queryClient.ensureQueryData(accountQuery);
    if (account.role !== "admin") throw redirect({ to: "/dashboard" });
    await context.queryClient.ensureQueryData(trainingAdminQuery);
  },
  component: AdminTraining,
});

function AdminTraining() {
  const { data } = useSuspenseQuery(trainingAdminQuery);
  return (
    <main className="page-width py-12 space-y-10">
      <header>
        <p className="eyebrow">Admin · Training</p>
        <h1 className="section-title mt-3">Training performance</h1>
        <p className="section-copy mt-3">Private to Fursa admins. Never shared with employers.</p>
      </header>
      <section className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead className="bg-secondary/50 text-left"><tr>{["Worker", "Lessons", "Practice tasks", "Avg quality", "Checkpoint attempts", "Latest score", "Status"].map((h) => <th key={h} className="p-3 font-medium">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-border">
            {data.workers.length === 0 && <tr><td colSpan={7} className="p-4 text-muted-foreground">No workers yet.</td></tr>}
            {data.workers.map((w) => (
              <tr key={w.id}>
                <td className="p-3">{w.name || "—"}<span className="block text-xs text-muted-foreground">{w.country}</span></td>
                <td className="p-3">{w.lessonsDone}/{w.lessonTotal}</td>
                <td className="p-3">{w.practiceCompleted}</td>
                <td className="p-3">{w.practiceCompleted ? `${w.averageQuality}%` : "—"}</td>
                <td className="p-3">{w.checkpointAttempts}</td>
                <td className="p-3">{w.latestScore === null ? "—" : `${w.latestScore}%`}</td>
                <td className="p-3">{w.checkpointAttempts === 0 ? <Badge variant="secondary">Not taken</Badge> : w.passed ? <Badge>Passed</Badge> : <Badge variant="outline">Not passed</Badge>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="space-y-3">
        <h2 className="font-semibold text-lg">Practice task library</h2>
        {data.tasks.map((t) => (
          <details key={t.id} className="rounded-lg border border-border p-4 text-sm">
            <summary className="cursor-pointer flex flex-wrap items-center gap-2">
              <Badge variant={t.mode === "checkpoint" ? "default" : "secondary"}>{t.mode}</Badge>
              <span className="font-medium">{t.slug}</span>
              <span className="text-muted-foreground">· {t.task_type} · {t.difficulty} · {t.source_type}{t.active ? "" : " · inactive"}</span>
            </summary>
            <div className="mt-3 space-y-2">
              <p><strong>Prompt:</strong> {t.user_prompt}</p>
              <p><strong>Response A:</strong> {t.response_a}</p>
              <p><strong>Response B:</strong> {t.response_b}</p>
              {t.ref && <>
                <p><strong>Reference:</strong> {PREFERENCES.find((p) => p.value === t.ref?.expected_preference)?.label}{t.ref.acceptable_alternatives.length ? ` (also accepted: ${t.ref.acceptable_alternatives.join(", ")})` : ""}</p>
                <p><strong>Expected issues:</strong> {t.ref.expected_issues.map(dimensionLabel).join(", ")}</p>
                <p><strong>Expert explanation:</strong> {t.ref.expert_explanation}</p>
              </>}
            </div>
          </details>
        ))}
      </section>
    </main>
  );
}
