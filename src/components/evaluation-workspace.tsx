import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { DIMENSIONS, PREFERENCES, MIN_EXPLANATION, dimensionLabel, type Preference } from "@/lib/evaluation-scoring";

export type WorkspaceTask = { id: string; title?: string; context_passage?: string | null; user_prompt: string; shownA: string; shownB: string; flipped: boolean; rubric_dimensions: string[]; difficulty: string; instructions: string };
export type Submission = { choice: Preference; dimensions: string[]; explanation: string };

const RUBRIC = [
  ["Accuracy", "Factually correct, no unsupported claims."],
  ["Instruction Following", "Does exactly what the user asked."],
  ["Relevance & Helpfulness", "Addresses the need, nothing missing or excessive."],
  ["Reasoning", "Logic is coherent; conclusions are supported."],
  ["Context & Safety", "Fits the real-world, regional and safety situation."],
];

/** Reusable evaluation workspace — the same component future paid work will use. */
export function EvaluationWorkspace({ task, label, onSubmit, disabled, locked }: { task: WorkspaceTask; label: string; onSubmit: (s: Submission) => Promise<void>; disabled?: boolean; locked?: boolean }) {
  const [choice, setChoice] = useState<Preference | null>(null);
  const [dims, setDims] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ready = !!choice && text.trim().length >= MIN_EXPLANATION;
  const submit = async () => {
    if (!choice) return;
    setBusy(true); setError("");
    try { await onSubmit({ choice, dimensions: dims, explanation: text }); }
    catch (e) { setError(e instanceof Error ? e.message : "Something went wrong."); }
    finally { setBusy(false); }
  };
  const off = disabled || locked || busy;
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_16rem]">
      <div className="space-y-6">
        <div>
          <p className="eyebrow">{label}</p>
          <h1 className="text-2xl font-semibold mt-2">{task.title || "Evaluation Task"}</h1>
          <div className="mt-2 flex flex-wrap gap-2">
            <Badge variant="secondary" className="capitalize">{task.difficulty}</Badge>
            {task.rubric_dimensions.map((d) => <Badge key={d} variant="outline">Evaluate: {dimensionLabel(d)}</Badge>)}
          </div>
        </div>
        {task.instructions && <p className="text-sm text-muted-foreground">{task.instructions}</p>}
        {task.context_passage && (
          <section className="rounded-lg border-l-4 border-primary bg-card p-4">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Source passage</h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed">{task.context_passage}</p>
          </section>
        )}
        <section className="rounded-lg border border-border bg-secondary/40 p-4">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">User prompt</h2>
          <p className="mt-2 whitespace-pre-line">{task.user_prompt}</p>
        </section>
        <div className="grid gap-4 md:grid-cols-2">
          {[["A", task.shownA], ["B", task.shownB]].map(([k, body]) => (
            <section key={k} className="rounded-lg border border-border bg-card p-4">
              <h2 className="text-sm font-semibold">Response {k}</h2>
              <p className="mt-2 text-sm whitespace-pre-line leading-relaxed">{body}</p>
            </section>
          ))}
        </div>
        <fieldset disabled={off} className="space-y-2">
          <legend className="font-medium">Which response is better overall?</legend>
          <div role="radiogroup" className="grid gap-2 sm:grid-cols-2">
            {PREFERENCES.map((p) => (
              <label key={p.value} className={`flex cursor-pointer items-center gap-2 rounded-md border p-3 text-sm focus-within:ring-2 focus-within:ring-ring ${choice === p.value ? "border-primary bg-primary/5" : "border-border"}`}>
                <input type="radio" name="pref" className="accent-[var(--primary)]" checked={choice === p.value} onChange={() => setChoice(p.value)} />{p.label}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset disabled={off} className="space-y-2">
          <legend className="font-medium">What influenced your judgment?</legend>
          <div className="flex flex-wrap gap-2">
            {DIMENSIONS.map((d) => {
              const on = dims.includes(d.value);
              return (
                <label key={d.value} className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm focus-within:ring-2 focus-within:ring-ring ${on ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>
                  <input type="checkbox" className="sr-only" checked={on} onChange={() => setDims(on ? dims.filter((x) => x !== d.value) : [...dims, d.value])} />{d.label}
                </label>
              );
            })}
          </div>
        </fieldset>
        <div className="space-y-2">
          <label htmlFor="why" className="font-medium">Explain your decision</label>
          <Textarea id="why" disabled={off} value={text} onChange={(e) => setText(e.target.value)} rows={3} placeholder="Point to the specific problem or strength, and which rubric dimension it relates to." />
          <p className="text-xs text-muted-foreground">At least {MIN_EXPLANATION} characters.</p>
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
        {!locked && <Button onClick={submit} disabled={!ready || off}>{busy ? "Submitting…" : "Submit evaluation"}</Button>}
      </div>
      <aside className="h-fit rounded-lg border border-border bg-card p-4 lg:sticky lg:top-4">
        <h2 className="text-sm font-semibold">Evaluation rubric</h2>
        <dl className="mt-3 space-y-3 text-sm">
          {RUBRIC.map(([n, b]) => <div key={n}><dt className="font-medium">{n}</dt><dd className="text-muted-foreground text-xs">{b}</dd></div>)}
        </dl>
      </aside>
    </div>
  );
}
