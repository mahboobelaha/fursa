import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Check, Plus } from "lucide-react";
import { accountQuery } from "@/lib/account-query";
import { workerProfileQuery } from "@/lib/worker-query";
import { saveWorkerProfile, workerProfileSchema, type WorkerProfileInput } from "@/lib/worker.functions";
import { EDUCATION_LEVELS, EXPERIENCE_AREAS, GRADUATION_STATUSES, LANGUAGES, SKILLS, WEEKLY_HOURS, WORK_INTERESTS } from "@/lib/worker-options";
import { pageHead } from "@/lib/metadata";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";

export const Route = createFileRoute("/_authenticated/onboarding")({
  head: () => pageHead("Set up your profile", "Tell Fursa about your background so we can guide your pathway."),
  loader: async ({ context }) => {
    const account = await context.queryClient.ensureQueryData(accountQuery);
    if (account.role !== "worker") throw redirect({ to: "/dashboard" });
    await context.queryClient.ensureQueryData(workerProfileQuery);
  },
  component: Onboarding,
});

const STEPS = ["Basic information", "Education", "Professional background", "Skills", "Work interests", "Availability", "Review"];
const selectCls = "flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm";

function Onboarding() {
  const { data: existing } = useSuspenseQuery(workerProfileQuery);
  const navigate = useNavigate();
  const cache = useQueryClient();
  const save = useServerFn(saveWorkerProfile);
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [custom, setCustom] = useState("");
  const [f, setF] = useState<WorkerProfileInput>({
    first_name: existing?.first_name ?? "",
    last_name: existing?.last_name ?? "",
    country: existing?.country ?? "",
    city_region: existing?.city_region ?? null,
    preferred_language: existing?.preferred_language ?? "",
    other_languages: existing?.other_languages ?? [],
    timezone: existing?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
    education_level: existing?.education_level ?? "",
    field_of_study: existing?.field_of_study ?? "",
    school: existing?.school ?? null,
    graduation_status: existing?.graduation_status ?? "",
    certifications: existing?.certifications ?? null,
    experience_areas: existing?.experience_areas ?? [],
    experience_description: existing?.experience_description ?? null,
    skills: existing?.skills ?? [],
    work_interests: existing?.work_interests ?? [],
    weekly_hours: existing?.weekly_hours ?? "",
    has_internet: existing?.has_internet ?? false,
    has_computer: existing?.has_computer ?? false,
    has_smartphone: existing?.has_smartphone ?? false,
  });
  const set = <K extends keyof WorkerProfileInput>(k: K, v: WorkerProfileInput[K]) => setF((p) => ({ ...p, [k]: v }));
  const toggle = (k: "other_languages" | "experience_areas" | "skills" | "work_interests", v: string) =>
    set(k, f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v]);
  const opt = (v: string) => (v.trim() ? v : null);

  const valid = [
    f.first_name.trim() && f.last_name.trim() && f.country.trim() && f.preferred_language && f.timezone.trim(),
    f.education_level && f.field_of_study.trim() && f.graduation_status,
    f.experience_areas.length > 0,
    f.skills.length > 0,
    f.work_interests.length > 0,
    f.weekly_hours,
    true,
  ][step];

  async function finish() {
    setBusy(true);
    setError("");
    try {
      await save({ data: workerProfileSchema.parse(f) });
      await cache.invalidateQueries({ queryKey: ["worker-profile"] });
      await navigate({ to: "/worker" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setBusy(false);
    }
  }

  const chips = (k: "other_languages" | "experience_areas" | "skills" | "work_interests", options: string[]) => (
    <div className="flex flex-wrap gap-2">
      {Array.from(new Set([...options, ...f[k]])).map((o) => (
        <Button key={o} type="button" size="sm" variant={f[k].includes(o) ? "default" : "outline"} onClick={() => toggle(k, o)} aria-pressed={f[k].includes(o)}>
          {f[k].includes(o) && <Check />}{o}
        </Button>
      ))}
    </div>
  );

  return (
    <main className="page-width py-10 max-w-2xl">
      <p className="eyebrow">Step {step + 1} of {STEPS.length}</p>
      <div className="flex gap-1 mt-3">
        {STEPS.map((s, i) => <div key={s} className={`h-1 flex-1 rounded-full ${i <= step ? "bg-primary" : "bg-border"}`} />)}
      </div>
      <h1 className="section-title mt-6">{STEPS[step]}</h1>

      <div className="mt-8 space-y-5">
        {step === 0 && (<>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="First name"><Input value={f.first_name} onChange={(e) => set("first_name", e.target.value)} maxLength={60} /></Field>
            <Field label="Last name"><Input value={f.last_name} onChange={(e) => set("last_name", e.target.value)} maxLength={60} /></Field>
            <Field label="Country"><Input value={f.country} onChange={(e) => set("country", e.target.value)} maxLength={80} /></Field>
            <Field label="City / region (optional)"><Input value={f.city_region ?? ""} onChange={(e) => set("city_region", opt(e.target.value))} maxLength={80} /></Field>
            <Field label="Preferred language">
              <select className={selectCls} value={f.preferred_language} onChange={(e) => set("preferred_language", e.target.value)}>
                <option value="">Select…</option>{LANGUAGES.map((l) => <option key={l}>{l}</option>)}
              </select>
            </Field>
            <Field label="Time zone"><Input value={f.timezone} onChange={(e) => set("timezone", e.target.value)} maxLength={60} /></Field>
          </div>
          <Field label="Other languages">{chips("other_languages", LANGUAGES.filter((l) => l !== f.preferred_language))}</Field>
          <p className="text-xs text-muted-foreground">Your last name and location stay private. Employers will only see your first name.</p>
        </>)}
        {step === 1 && (<>
          <Field label="Highest level of education">
            <select className={selectCls} value={f.education_level} onChange={(e) => set("education_level", e.target.value)}>
              <option value="">Select…</option>{EDUCATION_LEVELS.map((l) => <option key={l}>{l}</option>)}
            </select>
          </Field>
          <Field label="Field of study"><Input value={f.field_of_study} onChange={(e) => set("field_of_study", e.target.value)} maxLength={100} /></Field>
          <Field label="School / university (optional)"><Input value={f.school ?? ""} onChange={(e) => set("school", opt(e.target.value))} maxLength={120} /></Field>
          <Field label="Graduation status">
            <select className={selectCls} value={f.graduation_status} onChange={(e) => set("graduation_status", e.target.value)}>
              <option value="">Select…</option>{GRADUATION_STATUSES.map((l) => <option key={l}>{l}</option>)}
            </select>
          </Field>
          <Field label="Additional certifications or training (optional)"><Textarea value={f.certifications ?? ""} onChange={(e) => set("certifications", opt(e.target.value))} maxLength={500} /></Field>
        </>)}
        {step === 2 && (<>
          <Field label="What areas do you have experience or knowledge in?">{chips("experience_areas", EXPERIENCE_AREAS)}</Field>
          <Field label="Tell us about your experience. (optional)"><Textarea rows={5} value={f.experience_description ?? ""} onChange={(e) => set("experience_description", opt(e.target.value))} maxLength={1000} /></Field>
        </>)}
        {step === 3 && (<>
          <Field label="Select your skills">{chips("skills", SKILLS)}</Field>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const v = custom.trim(); if (v && !f.skills.includes(v)) set("skills", [...f.skills, v]); setCustom(""); }}>
            <Input value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="Add another skill" maxLength={60} />
            <Button type="submit" variant="outline"><Plus />Add</Button>
          </form>
        </>)}
        {step === 4 && (<>
          <Field label="What types of work are you interested in preparing for?">{chips("work_interests", WORK_INTERESTS)}</Field>
          <p className="text-xs text-muted-foreground">This is only about your interests — not a qualification.</p>
        </>)}
        {step === 5 && (<>
          <Field label="How much time can you dedicate?">
            <div className="grid gap-2 sm:grid-cols-2">
              {WEEKLY_HOURS.map((h) => <Button key={h} type="button" variant={f.weekly_hours === h ? "default" : "outline"} onClick={() => set("weekly_hours", h)}>{h}</Button>)}
            </div>
          </Field>
          <Field label="Do you currently have:">
            <div className="space-y-3">
              {([["has_internet", "Reliable internet access"], ["has_computer", "Access to a laptop / computer"], ["has_smartphone", "Access to a smartphone"]] as const).map(([k, l]) => (
                <label key={k} className="flex items-center gap-3 text-sm"><Checkbox checked={f[k]} onCheckedChange={(v) => set(k, v === true)} />{l}</label>
              ))}
            </div>
          </Field>
          <p className="text-xs text-muted-foreground">This helps us plan support for you. It never affects your eligibility.</p>
        </>)}
        {step === 6 && (
          <dl className="rounded-lg border border-border p-6 grid gap-3 text-sm">
            {([["Name", `${f.first_name} ${f.last_name}`], ["Location", [f.city_region, f.country].filter(Boolean).join(", ")], ["Languages", [f.preferred_language, ...f.other_languages].join(", ")], ["Education", `${f.education_level} · ${f.field_of_study} · ${f.graduation_status}`], ["Areas", f.experience_areas.join(", ")], ["Skills", f.skills.join(", ")], ["Interests", f.work_interests.join(", ")], ["Availability", f.weekly_hours]] as const).map(([k, v]) => (
              <div key={k} className="grid grid-cols-[7rem_1fr] gap-3"><dt className="text-muted-foreground">{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
        )}
      </div>

      {error && <p role="alert" className="text-sm text-destructive mt-5">{error}</p>}
      <div className="flex justify-between mt-10">
        <Button variant="ghost" onClick={() => setStep(step - 1)} disabled={step === 0 || busy}><ArrowLeft />Back</Button>
        {step < STEPS.length - 1 ? (
          <Button onClick={() => setStep(step + 1)} disabled={!valid}>Continue<ArrowRight /></Button>
        ) : (
          <Button onClick={finish} disabled={busy}>{busy ? "Saving…" : "Enter Fursa"}<ArrowRight /></Button>
        )}
      </div>
    </main>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <div><p className="form-label">{label}</p>{children}</div>;
}
