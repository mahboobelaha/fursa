import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Check, Lock, ArrowRight, Award, BriefcaseBusiness, ShieldCheck, Sparkles, Wallet, GraduationCap, ClipboardCheck, UserRound } from "lucide-react";
import { workerProfileQuery } from "@/lib/worker-query";
import { journeyStages } from "@/lib/worker-options";
import { pageHead } from "@/lib/metadata";
import { myVerificationQuery, STATUS_TEXT } from "@/lib/verification-query";
import { trainingQuery } from "@/lib/training-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DemoJourney } from "@/components/demo-journey";
import { demoAcademyQuery } from "@/lib/demo-query";

export const Route = createFileRoute("/_authenticated/worker/")({
  head: () => pageHead("Worker home", "Your Fursa journey from verification to paid digital work."),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(myVerificationQuery), context.queryClient.ensureQueryData(trainingQuery), context.queryClient.ensureQueryData(demoAcademyQuery)]),
  component: WorkerHome,
});

const STATUS_LABEL = { completed: "Completed", next: "Next step", "not-started": "Not started", locked: "Locked" } as const;

function WorkerHome() {
  const { data: p } = useSuspenseQuery(workerProfileQuery);
  if (!p) return null;
  const { data: v } = useSuspenseQuery(myVerificationQuery);
  const { data: t } = useSuspenseQuery(trainingQuery);
  const verified = v.status === "verified";
  const lessonLink = t.nextLessonSlug ? <Link to="/worker/training/$lesson" params={{ lesson: t.nextLessonSlug }}>Continue Training</Link> : <Link to="/worker/training">View Training</Link>;
  const stages = journeyStages(p, v.status);
  const cards = [
    { icon: UserRound, title: "Profile", status: "completed", body: "Your private profile is complete." },
    verified
      ? { icon: ShieldCheck, title: "Verification", status: "completed", label: "Verified ✓", body: `Verified by ${v.organization}.` }
      : { icon: ShieldCheck, title: "Verification", status: "next", label: v.status === "not_submitted" ? undefined : STATUS_TEXT[v.status], body: v.status === "pending" ? `${v.organization} is reviewing your profile.` : "Get verified by a trusted Fursa partner.", action: <Button size="sm" asChild><Link to="/worker/verification">{v.status === "not_submitted" ? "Start Verification" : "View Verification"}</Link></Button> },
    { icon: GraduationCap, title: "Training", status: verified ? "next" : "not-started", body: "AI Evaluation Specialist — learn the skills needed to evaluate and improve AI systems.", action: <Button size="sm" variant="outline" asChild>{lessonLink}</Button> },
    { icon: ClipboardCheck, title: "Assessment", status: "locked", body: "Complete the required training to unlock your assessment." },
    { icon: Award, title: "Credential", status: "locked", body: "Earn a verified Fursa credential after demonstrating your skills." },
    { icon: BriefcaseBusiness, title: "Work", status: "locked", body: "Qualified workers can access paid opportunities matching their verified skills." },
    { icon: Wallet, title: "Earnings", status: "locked", body: "Your earnings from completed work will appear here.", extra: "0 sats" },
  ] as const;
  return (
    <div className="py-10 space-y-12">
      <header>
        <p className="eyebrow">Worker</p>
        <h1 className="section-title mt-3">Welcome back, {p.first_name}</h1>
        <p className="section-copy mt-3">Your pathway to digital work starts here.</p>
      </header>

      <DemoJourney />
      <ol className="grid grid-cols-7 gap-2" aria-label="Your journey">
        {stages.map((s) => (
          <li key={s.key} className="text-center">
            <div className={`h-1.5 rounded-full ${s.status === "completed" ? "bg-primary" : s.status === "next" ? "bg-primary/50" : "bg-border"}`} />
            <p className={`mt-2 text-xs font-medium ${s.status === "locked" ? "text-muted-foreground" : ""}`}>{s.label}</p>
          </li>
        ))}
      </ol>

      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {cards.map((c, i) => (
          <article key={c.title} className={`rounded-lg border border-border p-5 bg-card ${c.status === "locked" ? "opacity-75" : ""} ${c.status === "next" ? "ring-1 ring-primary" : ""}`}>
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">{i + 1}. {c.title}</span>
              <Badge variant={c.status === "next" ? "default" : "secondary"} className="gap-1">
                {c.status === "completed" && <Check size={12} />}
                {c.status === "locked" && <Lock size={12} />}
                {("label" in c && c.label) || STATUS_LABEL[c.status as keyof typeof STATUS_LABEL]}
              </Badge>
            </div>
            <c.icon className="text-primary mt-4" size={24} strokeWidth={1.5} />
            {"extra" in c && <p className="text-2xl font-semibold mt-3">{c.extra}</p>}
            <p className="section-copy text-sm mt-3">{c.body}</p>
            {"action" in c && <div className="mt-4">{c.action}</div>}
          </article>
        ))}
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <article className="rounded-lg border border-border p-6">
          <h2 className="font-semibold">Your Profile</h2>
          <dl className="mt-4 grid gap-3 text-sm">
            <Row k="Education" v={`${p.education_level} · ${p.field_of_study}`} />
            <Row k="Professional areas" v={p.experience_areas.join(", ")} />
            <Row k="Top skills" v={p.skills.slice(0, 5).join(", ")} />
            <Row k="Languages" v={[p.preferred_language, ...p.other_languages].join(", ")} />
            <Row k="Country" v={p.country} />
          </dl>
          <Button variant="outline" size="sm" className="mt-5" asChild><Link to="/onboarding">Edit Profile</Link></Button>
        </article>
        <article className="rounded-lg border border-border p-6">
          <h2 className="font-semibold">Your Current Pathway</h2>
          <p className="mt-4 text-lg font-medium">AI Evaluation Specialist</p>
          <p className="text-sm text-muted-foreground mt-1">Module {t.progress.currentModulePosition} of {t.modules.length}</p>
          <div className="mt-4 h-2 rounded-full bg-secondary"><div className="h-2 rounded-full bg-primary" style={{ width: `${t.progress.overall}%` }} /></div>
          <p className="text-xs text-muted-foreground mt-2">Progress: {t.progress.overall}%</p>
          <Button size="sm" className="mt-5" asChild>{lessonLink}</Button>
        </article>
        <article className="rounded-lg border border-border p-6">
          <h2 className="font-semibold">Credentials</h2>
          <Award className="text-muted-foreground mt-4" size={22} />
          <p className="mt-3 font-medium">No credentials yet</p>
          <p className="section-copy text-sm mt-1">Complete training and assessments to build your verified skill profile.</p>
        </article>
        <article className="rounded-lg border border-border p-6">
          <h2 className="font-semibold">Opportunities</h2>
          <Sparkles className="text-muted-foreground mt-4" size={22} />
          <p className="mt-3 font-medium">Opportunities unlock as you become certified.</p>
        </article>
      </section>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="grid grid-cols-[9rem_1fr] gap-3">
      <dt className="text-muted-foreground">{k}</dt>
      <dd>{v || "—"}</dd>
    </div>
  );
}
