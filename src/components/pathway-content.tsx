import {
  BookOpen,
  BadgeCheck,
  BriefcaseBusiness,
  CircleDollarSign,
  ArrowUpRight,
  ScanText,
  BrainCircuit,
  ShieldCheck,
  Globe2,
  CheckCheck,
  Sparkles,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

const steps = [
  {
    icon: BookOpen,
    title: "Learn",
    copy: "Build on what you know. Develop skills for a changing world of work.",
  },
  {
    icon: BadgeCheck,
    title: "Prove your skills",
    copy: "Turn your ability into trusted, verified job readiness.",
  },
  {
    icon: BriefcaseBusiness,
    title: "Work",
    copy: "Connect with opportunities that value your skills and expertise.",
  },
  {
    icon: CircleDollarSign,
    title: "Earn",
    copy: "Put your talent to work. Build income and a more independent future.",
  },
];
export function Journey() {
  return (
    <section className="py-16 bg-background">
      <div className="page-width">
        <div className="text-center">
          <p className="eyebrow justify-center">Your next chapter starts here</p>
          <h2 className="section-title mt-3">Your skills. A clear path forward.</h2>
          <p className="section-copy mt-3">
            More than learning. More than a job board. A bridge to real opportunity.
          </p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-8 mt-11">
          {steps.map((s, i) => (
            <div className="journey-step" key={s.title}>
              <div className="step-icon">
                <s.icon size={23} strokeWidth={1.6} />
              </div>
              <div className="flex gap-2 items-center mt-5">
                <span className="text-xs text-muted-foreground">0{i + 1}</span>
                <h3 className="font-bold text-base">{s.title}</h3>
              </div>
              <p className="section-copy mt-2 text-xs">{s.copy}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const skills = [
  {
    icon: ScanText,
    title: "AI response evaluation",
    copy: "Evaluate accuracy, relevance, and the quality of AI-generated responses.",
  },
  {
    icon: BrainCircuit,
    title: "Reasoning & data quality",
    copy: "Test reasoning, identify errors, and help build better, more reliable data.",
  },
  {
    icon: ShieldCheck,
    title: "Safety & human judgment",
    copy: "Bring thoughtful judgment to AI safety and responsible technology.",
  },
  {
    icon: Globe2,
    title: "Professional & regional expertise",
    copy: "Contribute the cultural knowledge and professional experience AI needs.",
  },
];
export function Pathways() {
  return (
    <section className="bg-surface-soft py-16">
      <div className="page-width">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div className="max-w-xl">
            <p className="eyebrow">
              <Sparkles size={14} /> Our first pathway
            </p>
            <h2 className="section-title mt-3">Human talent. Better AI.</h2>
            <p className="section-copy mt-4">
              The future of AI needs more human expertise, not less. Our first pathway will prepare
              women for the work that makes AI more accurate, useful, and responsible.
            </p>
          </div>
          <Button variant="outline" asChild>
            <Link to="/auth" search={{ mode: "signup", role: "worker" }}>
              Explore your potential <ArrowUpRight />
            </Link>
          </Button>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-8">
          {skills.map((s) => (
            <article className="pathway-card" key={s.title}>
              <s.icon className="text-primary mb-6" size={25} strokeWidth={1.6} />
              <h3 className="font-bold text-sm leading-6">{s.title}</h3>
              <p className="section-copy text-xs mt-2">{s.copy}</p>
            </article>
          ))}
        </div>
        <p className="text-xs text-muted-foreground flex items-center gap-2 mt-6">
          <CheckCheck size={15} className="text-primary" />
          Starting with AI. Built for a wider world of remote work.
        </p>
      </div>
    </section>
  );
}

export function Privacy() {
  return (
    <section className="privacy-band py-14">
      <div className="page-width flex flex-col md:flex-row gap-8 md:items-center md:justify-between">
        <div className="flex gap-5 items-start">
          <div className="border border-primary-foreground/30 rounded-full p-4">
            <ShieldCheck size={28} strokeWidth={1.5} />
          </div>
          <div className="max-w-lg">
            <p className="text-xs uppercase font-semibold mb-3">Opportunity, without compromise</p>
            <h2 className="section-title">
              Private identity.
              <br />
              Verified ability.
            </h2>
            <p className="section-copy mt-4">
              Your talent should open doors—not put your privacy at risk. Fursa is built around
              trusted verification and skills-first opportunity.
            </p>
          </div>
        </div>
        <div className="md:max-w-xs">
          <p className="text-sm leading-7">
            Starting with women in Afghanistan.
            <br />
            Looking toward a world where ability has no borders.
          </p>
          <Button asChild variant="secondary" className="mt-5">
            <Link to="/about">
              The Fursa approach <ArrowUpRight />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
