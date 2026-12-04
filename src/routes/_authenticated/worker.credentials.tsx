import { useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { BadgeCheck, ShieldCheck } from "lucide-react";
import { passportQuery } from "@/lib/work-query";
import { trainingQuery } from "@/lib/training-query";
import { pageHead } from "@/lib/metadata";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AwardSeal } from "@/components/award-seal";

export const Route = createFileRoute("/_authenticated/worker/credentials")({
  head: () => pageHead("Skill Passport", "Your verified Fursa credentials and professional profile."),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(passportQuery), context.queryClient.ensureQueryData(trainingQuery)]),
  errorComponent: ({ error }) => <p role="alert" className="py-10">{String(error instanceof Error ? error.message : error)}</p>,
  component: Passport,
});

const fmt = (d: string) => new Date(d).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });

function Passport() {
  const { data: p } = useSuspenseQuery(passportQuery);
  const { data: training } = useSuspenseQuery(trainingQuery);
  // Arriving from "View badge" lands on that badge rather than the top of the page.
  useEffect(() => {
    const frame = requestAnimationFrame(() => document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ block: "center" }));
    return () => cancelAnimationFrame(frame);
  }, []);
  const cred = p.credentials.find((c: { slug: string }) => c.slug === "ai-evaluation-specialist");
  return (
    <div className="py-10 space-y-8 max-w-4xl">
      <header className="rounded-lg border border-border bg-card p-6">
        <p className="eyebrow">Fursa Skill Passport</p>
        <h1 className="section-title mt-3">Your verified ability</h1>
        <p className="section-copy mt-3">Verified skills, languages and credentials form your professional profile.</p>
        <div className="flex flex-wrap gap-2 mt-4">{p.languages.map(language => <Badge key={language} variant="secondary">{language}</Badge>)}{p.skills.map(skill => <Badge key={skill} variant="secondary">{skill}</Badge>)}</div>
        {p.verified
          ? <p className="mt-2 flex items-center gap-2 text-sm"><ShieldCheck size={16} className="text-primary" />Verified by {p.organization}</p>
          : <p className="mt-2 text-sm text-muted-foreground">Partner verification not yet complete.</p>}
      </header>

      <section>
        <h2 className="font-semibold text-lg">Credentials</h2>
        <article className={`mt-3 rounded-lg border p-6 ${cred ? "border-primary bg-card" : "border-border"}`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <BadgeCheck className={cred ? "text-primary" : "text-muted-foreground"} size={28} strokeWidth={1.5} />
              <p className="font-semibold text-lg">Fursa Certified: AI Evaluation Specialist</p>
            </div>
            <Badge variant={cred ? "default" : "secondary"}>{cred ? "Active" : "In Progress"}</Badge>
          </div>
          {cred ? (
            <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
              <Row k="Qualification score" v={`${cred.score}%`} />
              <Row k="Issued by" v="Fursa / Digital Citizen Fund" />
              <Row k="Status" v="Active" />
              <Row k="Date earned" v={fmt(cred.issuedAt)} />
              <Row k="Credential ID" v={`FUR-AIES-${cred.id.slice(0, 8).toUpperCase()}`} />
            </dl>
          ) : (
            <div className="mt-4">
              <p className="section-copy text-sm">Complete training and pass the Final Qualification to earn this credential.</p>
              <Button size="sm" variant="outline" className="mt-4" asChild><Link to="/worker/training">Continue training</Link></Button>
            </div>
          )}
        </article>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        {(training.badges ?? []).map(b => <article key={b.moduleId} id={`badge-module-${b.position}`} className="award-card rounded-lg border border-border bg-card p-6 md:col-span-2"><div className="award-body"><Badge variant="secondary">Training badge · Module {b.position} of {training.modules.length}</Badge><h2 className="font-semibold text-lg mt-3">{b.title} — Module Badge</h2><dl className="grid gap-3 text-sm sm:grid-cols-2 mt-4"><Row k="Completion date" v={b.earnedAt ? fmt(b.earnedAt) : "Completed"} /><Row k="Lessons completed" v={`${b.lessons} of ${b.lessons}`} /></dl><Button variant="outline" asChild className="mt-4"><Link to="/worker/training">View training</Link></Button></div><AwardSeal className="award-seal" /></article>)}
        {(p.credentials as { id: string; isDemo: boolean; title: string; score: number; issuedAt: string; demonstratedSkills: string[] }[]).filter(c => c.isDemo).map(c => <article key={c.id} className="award-card rounded-lg border border-border bg-card p-6 md:col-span-2"><div className="award-body"><Badge variant="secondary">Demonstration award · Demo projects only</Badge><h2 className="font-semibold text-lg mt-3">{c.title}</h2><dl className="grid gap-3 text-sm sm:grid-cols-2 mt-4"><Row k="Completion date" v={fmt(c.issuedAt)} /><Row k="Assessment result" v={`${c.score}% · Passed`} /></dl><div className="flex flex-wrap gap-2 mt-4">{c.demonstratedSkills.map(skill => <Badge key={skill} variant="secondary">{skill}</Badge>)}</div><Button variant="outline" asChild className="mt-4"><Link to="/worker/opportunities">View Eligible Opportunities</Link></Button></div><AwardSeal className="award-seal" /></article>)}
        <article className="rounded-lg border border-border p-6">
          <h2 className="font-semibold">Professional background</h2>
          <p className="text-sm mt-3">{p.background?.areas.join(", ") || "Not available"}</p>
          <p className="text-sm text-muted-foreground mt-2">{p.background?.education}</p>
          {p.background?.description && <p className="section-copy text-sm mt-3">{p.background.description}</p>}
        </article>
        <article className="rounded-lg border border-border p-6">
          <h2 className="font-semibold">Languages & regional expertise</h2>
          <p className="text-sm mt-3">{p.languages.join(", ")}</p>
          <p className="text-sm text-muted-foreground mt-2">Regional expertise: {p.region}</p>
        </article>
        <article className="rounded-lg border border-border p-6 md:col-span-2">
          <h2 className="font-semibold">Verified skills</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {cred && <Badge>AI response evaluation</Badge>}
            {p.skills.map((s) => <Badge key={s} variant="secondary">{s}</Badge>)}
          </div>
        </article>
      </section>
    </div>
  );
}
function Row({ k, v }: { k: string; v: string }) {
  return <div><dt className="text-muted-foreground">{k}</dt><dd className="font-medium mt-0.5">{v}</dd></div>;
}
