import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, Check, ShieldCheck, Sparkles, Globe2 } from "lucide-react";
import hero from "@/assets/fursa-hero.asset.json";
import { Button } from "@/components/ui/button";
import { Journey, Pathways, Privacy } from "@/components/pathway-content";
import { SiteFooter } from "@/components/site-footer";
import { pageHead } from "@/lib/metadata";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Fursa — Your ability. Your opportunity.",
      "Turn your existing skills, education, and new training into opportunity. Fursa prepares women for modern remote work, starting with AI.",
    ),
  component: Index,
});

function Index() {
  return (
    <main>
      <section className="hero">
        <img
          className="hero-image"
          src={hero.url}
          alt="A confident woman working at a laptop in a bright modern workspace"
          fetchPriority="high"
        />
        <div className="hero-wash" />
        <div className="page-width hero-content">
          <p className="eyebrow">
            <span className="size-1.5 rounded-full bg-primary" />A new world of opportunity
          </p>
          <h1 className="hero-title">
            Your ability.
            <br />
            Your opportunity.
            <br />
            <em>Your future.</em>
          </h1>
          <p className="hero-description">
            Fursa helps women turn their skills, education, and ambition into meaningful remote
            work. Learn, prove what you can do, and take your next step forward.
          </p>
          <div className="flex flex-wrap gap-3 mt-7">
            <Button size="lg" asChild>
              <Link to="/auth" search={{ mode: "signup", role: "worker" }}>
                Join Fursa <ArrowUpRight />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link to="/auth" search={{ mode: "signup", role: "employer" }}>
                Partner / Hire Talent <ArrowUpRight />
              </Link>
            </Button>
          </div>
          <p className="hero-note">
            <ShieldCheck size={14} />
            Private identity. Verified ability.
          </p>
        </div>
        <div className="ability-note">
          <span className="rounded-full p-2 bg-secondary text-primary">
            <Check size={18} />
          </span>
          <div>
            <p className="font-bold text-xs">Talent has no borders.</p>
            <p className="text-muted-foreground text-[10px] mt-1">Opportunity shouldn’t either.</p>
          </div>
        </div>
      </section>
      <div className="border-b border-border py-5">
        <div className="page-width flex flex-col sm:flex-row sm:justify-between gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-2">
            <Globe2 size={16} className="text-primary" />
            Starting in Afghanistan. Built for a global future.
          </span>
          <span className="flex items-center gap-2">
            <Sparkles size={15} className="text-primary" />
            Real skills. Trusted talent. Meaningful work.
          </span>
        </div>
      </div>
      <Journey />
      <Pathways />
      <Privacy />
      <section className="py-16">
        <div className="page-width text-center">
          <p className="eyebrow justify-center">Progress starts with a first step</p>
          <h2 className="section-title mt-3">A future built on what you can do.</h2>
          <p className="section-copy mt-3">Bring your ambition. We’ll build the path together.</p>
          <div className="flex flex-wrap justify-center gap-3 mt-6">
            <Button asChild size="lg">
              <Link to="/auth" search={{ mode: "signup", role: "worker" }}>
                Join Fursa <ArrowUpRight />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link to="/partners">
                Partner with Fursa <ArrowUpRight />
              </Link>
            </Button>
          </div>
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}
