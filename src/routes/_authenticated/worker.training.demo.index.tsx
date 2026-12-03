import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, Award, BookOpen, Check, Clock } from "lucide-react";
import { demoAcademyQuery } from "@/lib/demo-query";
import { demoProgress } from "@/lib/demo-training";
import { pageHead } from "@/lib/metadata";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

export const Route = createFileRoute("/_authenticated/worker/training/demo/")({
  head: () => pageHead("Demo Training", "Fursa's short AI Essentials and AI Evaluation Specialist demonstration academy."),
  loader: ({ context }) => context.queryClient.ensureQueryData(demoAcademyQuery),
  component: DemoAcademy,
});

function DemoAcademy() {
  const { data: tracks } = useSuspenseQuery(demoAcademyQuery);
  return <div className="py-10 space-y-8">
    <header className="space-y-3"><Badge variant="secondary">Demo Training</Badge><h1 className="section-title">A short journey. Real progress.</h1><p className="section-copy max-w-2xl">Learn, practise and demonstrate your skills. These demonstration awards are separate from official Fursa qualifications.</p><Button asChild variant="outline" size="sm"><Link to="/worker/training">Full training academy</Link></Button></header>
    <ol aria-label="Demo journey" className="grid grid-cols-3 gap-4 border-y border-border py-5">{["Learn", "Prove your skills", "Explore work"].map((label, i) => <li key={label} className="text-sm"><span className="text-primary font-semibold">0{i + 1}</span><p className="mt-1 font-medium">{label}</p></li>)}</ol>
    <section className="grid gap-6 md:grid-cols-2">{tracks.map(track => {
      const complete = track.progress?.stage === 3;
      return <article key={track.slug} className="border border-border rounded-lg bg-card p-6 flex flex-col gap-5">
        <div className="flex justify-between items-center">{track.slug === "ai-essentials" ? <BookOpen className="text-primary" size={28} /> : <Award className="text-primary" size={28} />}<Badge variant={complete ? "default" : "secondary"}>{complete ? "Completed" : "Demo pathway"}</Badge></div>
        <div><h2 className="text-2xl font-semibold">{track.title}</h2><p className="section-copy text-sm mt-2">{track.description}</p></div>
        <ul className="space-y-2 text-sm">{track.skills.map(skill => <li className="flex gap-2" key={skill}><Check size={16} className="text-primary shrink-0" />{skill}</li>)}<li className="flex gap-2"><Award size={16} className="text-primary shrink-0" />{track.slug === "ai-essentials" ? "Demo completion badge" : "Demo competency assessment & credential"}</li></ul>
        <div className="mt-auto space-y-2"><div className="flex justify-between text-xs text-muted-foreground"><span className="flex items-center gap-1"><Clock size={13} />{track.duration}</span><span>{demoProgress(track.progress?.stage ?? 0)}%</span></div><Progress value={demoProgress(track.progress?.stage ?? 0)} /></div>
        <Button asChild><Link to="/worker/training/demo/$track" params={{ track: track.slug }}>{complete ? "View completion" : track.progress ? "Continue Training" : "Start Training"}<ArrowRight /></Link></Button>
      </article>;
    })}</section>
  </div>;
}