import { createFileRoute, Link } from "@tanstack/react-router";
import { Globe2, ShieldCheck, Sparkles, HeartHandshake } from "lucide-react";
import { FzChevron, FzCta, FzFooter, FzPageHero, FzPrivacyBand } from "@/components/fz-site";
import { pageHead } from "@/lib/metadata";

export const Route = createFileRoute("/about")({
  head: () =>
    pageHead(
      "About Fursa",
      "Capability, independence, and progress. Fursa is building a skills-first path to economic opportunity for women in underserved markets.",
    ),
  component: About,
});

const PRINCIPLES = [
  { icon: Globe2, title: "A bridge to modern work", copy: "Learning and existing skills become verified job readiness and, ultimately, paid work. Our first focus is the human expertise needed to evaluate and improve AI systems." },
  { icon: ShieldCheck, title: "Trust, without exposure", copy: "Trusted partners such as Digital Citizen Fund privately verify participants. Employers see ability, credentials and performance, never unnecessary personal details." },
  { icon: Sparkles, title: "Skills first, always", copy: "Credentials are earned on real tasks, scored against clear rubrics, so every opportunity is based on what you can do." },
  { icon: HeartHandshake, title: "Independence that lasts", copy: "Earnings go to a Bitcoin wallet you control, so financial progress doesn't depend on a bank account." },
];

function About() {
  return (
    <main className="fz-page">
      <FzPageHero
        eyebrow="About Fursa"
        title={<>Ability is everywhere.<br /><span style={{ color: "var(--fz-forest)" }}>Opportunity should be, too.</span></>}
        lead="Fursa is a workforce development and economic opportunity platform for women whose skills, education, and potential deserve a place in the global economy. We're starting with women in Afghanistan, with a vision to reach other underserved markets."
      >
        <Link to="/auth" search={{ mode: "signup", role: "worker" }} className="fz-split">Join Fursa<span><FzChevron /></span></Link>
        <Link to="/pathways" className="fz-ghost">See how it works</Link>
      </FzPageHero>

      <section className="fz-sec">
        <div className="fz-wrap">
          <p className="fz-eyebrow">What we believe</p>
          <h2 className="fz-h2" style={{ maxWidth: "760px" }}>Built on capability, independence, and progress.</h2>
          <div className="fz-grid" style={{ marginTop: "56px" }}>
            {PRINCIPLES.map((p) => (
              <article key={p.title} className="fz-card">
                <div className="fz-icon"><p.icon size={20} strokeWidth={1.8} /></div>
                <h3 className="fz-h3" style={{ marginTop: "20px" }}>{p.title}</h3>
                <p className="fz-body">{p.copy}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section style={{ paddingBottom: "120px" }}>
        <div className="fz-wrap">
          <div className="fz-panel" style={{ display: "flex", flexWrap: "wrap", gap: "40px", alignItems: "center", justifyContent: "space-between" }}>
            <blockquote style={{ margin: 0, flex: "1 1 min(560px, 100%)", fontSize: "clamp(26px, 3vw, 38px)", lineHeight: 1.25, letterSpacing: "-0.02em", color: "var(--fz-forest)" }}>
              “Your potential is public. Your personal information isn't.”
            </blockquote>
            <div style={{ flex: "1 1 min(300px, 100%)", maxWidth: "380px" }}>
              <p className="fz-eyebrow" style={{ marginBottom: "10px" }}>An initiative by</p>
              <p style={{ margin: 0, fontSize: "22px", fontWeight: 500 }}><a href="https://digitalcitizenfund.org/" target="_blank" rel="noopener noreferrer" style={{ textDecoration: "underline", textUnderlineOffset: "4px" }}>Digital Citizen Fund</a></p>
              <p className="fz-body">Years of work helping women in Afghanistan access digital skills, now extended into verified, paid opportunity.</p>
            </div>
          </div>
        </div>
      </section>

      <FzPrivacyBand />
      <FzCta title="A future built on what you can do." lead="Bring your ambition. We'll build the path together." />
      <FzFooter />
    </main>
  );
}
