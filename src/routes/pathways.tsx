import { createFileRoute, Link } from "@tanstack/react-router";
import { FzChevron, FzCta, FzFooter, FzPageHero, FzPrivacyBand } from "@/components/fz-site";
import { JourneyShowcase } from "@/components/journey-showcase";
import { pageHead } from "@/lib/metadata";

export const Route = createFileRoute("/pathways")({
  head: () =>
    pageHead(
      "Your path to remote work",
      "Learn, prove your skills, work, and earn. Explore Fursa's first pathway into human-centered AI work.",
    ),
  component: PathwayPage,
});

const SKILLS = [
  { title: "AI response evaluation", copy: "Evaluate accuracy, relevance, and the quality of AI-generated responses.", tags: ["Dari", "English", "Critical thinking"] },
  { title: "Reasoning & data quality", copy: "Test reasoning, identify errors, and help build better, more reliable data.", tags: ["Logic", "Attention to detail"] },
  { title: "Safety & human judgment", copy: "Bring thoughtful judgment to AI safety and responsible technology.", tags: ["Cultural context", "Safety review"] },
  { title: "Professional & regional expertise", copy: "Contribute the cultural knowledge and professional experience AI needs.", tags: ["Pashto", "Regional knowledge"] },
];

const MODULES = ["Foundations of AI evaluation", "The evaluation rubric", "Factuality & accuracy", "Instruction following", "Reasoning", "Context & safety", "Writing professional rationales", "Challenging the model"];

function PathwayPage() {
  return (
    <main className="fz-page">
      <FzPageHero
        eyebrow="The Fursa journey"
        title={<>From existing skills<br /><span style={{ color: "var(--fz-forest)" }}>to new opportunity.</span></>}
        lead="Your education, experience, and potential matter. Fursa is a structured pathway from what you already know to the skills modern remote work needs."
      >
        <Link to="/auth" search={{ mode: "signup", role: "worker" }} className="fz-split">Start your pathway<span><FzChevron /></span></Link>
      </FzPageHero>

      <section className="fz-sec">
        <div className="fz-wrap">
          <p className="fz-eyebrow">Your next chapter starts here</p>
          <h2 className="fz-h2">Your skills. A clear path forward.</h2>
          <p className="fz-lead">More than learning. More than a job board. A bridge to real opportunity.</p>
          <JourneyShowcase />
        </div>
      </section>

      <section className="fz-sec" style={{ background: "var(--fz-sage-2)" }}>
        <div className="fz-wrap">
          <p className="fz-eyebrow">Our first career pathway</p>
          <h2 className="fz-h2" style={{ maxWidth: "820px" }}>AI Evaluation Specialist</h2>
          <p className="fz-lead">8 modules and a Final Qualification, in about 3–6 weeks. Pass with 80% or more to earn “Fursa Certified — AI Evaluation Specialist”.</p>
          <div style={{ marginTop: "48px", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(420px, 100%), 1fr))", gap: "20px" }}>
            {SKILLS.map((s, i) => (
              <div key={s.title} style={{ padding: "1.5px", borderRadius: "22px", background: i === 0 ? "linear-gradient(135deg, #1D5C44, #D9A441, #7BB6CF)" : "#E3E6E0" }}>
                <div style={{ height: "100%", boxSizing: "border-box", background: "#FFFFFF", borderRadius: "21px", padding: "28px", display: "flex", flexDirection: "column", gap: "12px" }}>
                  <p style={{ margin: 0, fontSize: "14px", color: "#6E7A73" }}>Skill area 0{i + 1}</p>
                  <h3 className="fz-h3" style={{ fontSize: "24px" }}>{s.title}</h3>
                  <p className="fz-body" style={{ margin: 0 }}>{s.copy}</p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "6px" }}>
                    {s.tags.map((t) => <span key={t} className="fz-tag">{t}</span>)}
                  </div>
                  <span style={{ marginTop: "auto", paddingTop: "14px", display: "flex", alignItems: "center", gap: "8px", fontSize: "15px", fontWeight: 500 }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="var(--fz-lightning)" aria-hidden="true"><path d="M13 2L4 14h7l-1 8 9-12h-7z" /></svg>Paid in Bitcoin
                  </span>
                </div>
              </div>
            ))}
          </div>
          <div className="fz-card" style={{ marginTop: "20px" }}>
            <p className="fz-eyebrow" style={{ marginBottom: "16px" }}>Curriculum</p>
            <ol style={{ margin: 0, padding: 0, listStyle: "none", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(250px, 100%), 1fr))", gap: "12px 28px" }}>
              {MODULES.map((m, i) => (
                <li key={m} style={{ display: "flex", gap: "12px", fontSize: "16px" }}>
                  <span style={{ color: "var(--fz-forest)", fontWeight: 600 }}>{String(i + 1).padStart(2, "0")}</span>{m}
                </li>
              ))}
              <li style={{ display: "flex", gap: "12px", fontSize: "16px", fontWeight: 500 }}>
                <span style={{ color: "var(--fz-lightning)", fontWeight: 600 }}>★</span>Final Qualification
              </li>
            </ol>
          </div>
        </div>
      </section>

      <FzPrivacyBand />
      <FzCta title="Starting with AI. Built for a wider world of remote work." lead="Create your private account and take your first lesson today." />
      <FzFooter />
    </main>
  );
}
