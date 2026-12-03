import { Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { demoAcademyQuery } from "@/lib/demo-query";
import { demoProgress } from "@/lib/demo-training";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
export function DemoJourney() {
  const { data } = useSuspenseQuery(demoAcademyQuery);
  const evaluation = data.find(t => t.slug === "ai-evaluation-specialist");
  const stage = evaluation?.progress?.stage ?? 0;
  return <section className="border-y border-border py-6 space-y-4"><div className="flex flex-wrap justify-between gap-3"><div><Badge variant="secondary">Demo journey</Badge><h2 className="font-semibold text-lg mt-2">Learning → Verified skills → Work</h2></div><Button variant="outline" asChild><Link to={stage === 3 ? "/worker/opportunities" : "/worker/training/demo"}>{stage === 3 ? "View Eligible Opportunities" : "Demo Training"}</Link></Button></div><Progress value={demoProgress(stage)} /><p className="text-sm text-muted-foreground">{stage === 3 ? "AI Evaluation demo credential earned. DCF verification is also required for demo work." : `${demoProgress(stage)}% · ${["Start the short lesson", "Complete practice", "Submit the assessment"][stage] ?? "Continue demo training"}`}</p></section>;
}