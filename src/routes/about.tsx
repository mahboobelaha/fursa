import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldCheck, Globe2, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Privacy } from "@/components/pathway-content";
import { SiteFooter } from "@/components/site-footer";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/about")({
  head: () =>
    pageHead(
      "About Fursa",
      "Capability, independence, and progress. Fursa is building a skills-first path to economic opportunity for women in underserved markets.",
    ),
  component: About,
});
function About() {
  return (
    <main>
      <section className="page-width py-16">
        <p className="eyebrow">About Fursa</p>
        <h1 className="section-title mt-4 max-w-xl">
          Ability is everywhere.
          <br />
          Opportunity should be, too.
        </h1>
        <p className="section-copy mt-6 max-w-2xl">
          Fursa is a workforce development and economic opportunity platform for women whose skills,
          education, and potential deserve a place in the global economy. We’re starting with women
          in Afghanistan, with a vision to reach other underserved markets.
        </p>
        <div className="grid md:grid-cols-2 gap-10 mt-12">
          <div>
            <Globe2 className="text-primary" />
            <h2 className="text-lg font-bold mt-4">A bridge to modern work</h2>
            <p className="section-copy mt-3">
              Learning and existing skills become verified job readiness—and, ultimately, paid work.
              Our first focus is the human expertise needed to evaluate and improve AI systems.
            </p>
          </div>
          <div>
            <ShieldCheck className="text-primary" />
            <h2 className="text-lg font-bold mt-4">Trust, without unnecessary exposure</h2>
            <p className="section-copy mt-3">
              Trusted partners, including organizations such as Digital Citizen Fund, will privately
              verify participants. Employers will evaluate ability, credentials, and performance—not
              unnecessary sensitive identity information.
            </p>
          </div>
        </div>
        <Button className="mt-9" asChild>
          <Link to="/auth" search={{ mode: "signup", role: "worker" }}>
            Join Fursa <ArrowUpRight />
          </Link>
        </Button>
      </section>
      <Privacy />
      <SiteFooter />
    </main>
  );
}
