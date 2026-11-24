import { createFileRoute, Link } from "@tanstack/react-router";
import { Building2, ShieldCheck, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteFooter } from "@/components/site-footer";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/partners")({
  head: () =>
    pageHead(
      "Partner with Fursa",
      "Connect with a new world of human talent. Join Fursa as an employer, organization, or trusted workforce development partner.",
    ),
  component: Partners,
});
function Partners() {
  return (
    <main>
      <section className="bg-surface-soft py-16">
        <div className="page-width">
          <p className="eyebrow">For organizations</p>
          <h1 className="section-title mt-4 max-w-2xl">
            Human expertise.
            <br />A world of untapped talent.
          </h1>
          <p className="section-copy mt-6 max-w-xl">
            Help create a more capable, inclusive workforce. Fursa brings skills development,
            trusted verification, and work readiness together so talent can meet meaningful
            opportunity.
          </p>
          <Button asChild size="lg" className="mt-7">
            <Link to="/auth" search={{ mode: "signup", role: "employer" }}>
              Partner / Hire Talent <ArrowUpRight />
            </Link>
          </Button>
        </div>
      </section>
      <section className="page-width py-16 grid md:grid-cols-2 gap-12">
        <div>
          <Building2 size={28} className="text-primary" />
          <h2 className="text-xl font-bold mt-5">Employers & organizations</h2>
          <p className="section-copy mt-4">
            Connect with workers preparing for AI evaluation, data quality, safety, and other
            emerging remote roles. Evaluate talent based on demonstrated ability, professional
            expertise, and work performance.
          </p>
        </div>
        <div>
          <ShieldCheck size={28} className="text-primary" />
          <h2 className="text-xl font-bold mt-5">Trusted partners</h2>
          <p className="section-copy mt-4">
            Support women on their journey from existing skills to economic opportunity. Approved
            partners will help recruit, privately verify, and guide participants as the platform
            grows.
          </p>
          <p className="text-xs text-muted-foreground mt-5">
            Trusted partner access is granted by invitation.
          </p>
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}
