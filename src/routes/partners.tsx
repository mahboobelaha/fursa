import { createFileRoute, Link } from "@tanstack/react-router";
import { Building2, ShieldCheck } from "lucide-react";
import { FzChevron, FzCta, FzFooter, FzPageHero } from "@/components/fz-site";
import { pageHead } from "@/lib/metadata";

export const Route = createFileRoute("/partners")({
  head: () =>
    pageHead(
      "Partner with Fursa",
      "Connect with a new world of human talent. Join Fursa as an employer, organization, or trusted workforce development partner.",
    ),
  component: Partners,
});

const BENEFITS = [
  ["01", "Verified ability", "Every contributor is assessed on real tasks and verified by a trusted partner."],
  ["02", "Multilingual expertise", "Dari, Pashto, English, and more, with the regional context AI often misses."],
  ["03", "Private by design", "Hire on skills. Personal details stay protected."],
] as const;

const STEPS = [
  ["Post a project", "Describe the work, required credential, languages and payout."],
  ["Matched talent", "Only workers who meet every requirement can accept it."],
  ["Review the work", "See each task and rationale, rate quality, approve or request changes."],
  ["Pay in Bitcoin", "Approved work is paid straight to the worker's Lightning wallet."],
] as const;

function Partners() {
  return (
    <main className="fz-page">
      <FzPageHero
        eyebrow="For organizations"
        title={<>Human expertise.<br /><span style={{ color: "var(--fz-forest)" }}>A world of untapped talent.</span></>}
        lead="Work with women who bring language, cultural, and professional knowledge, assessed and verified before they join your project."
      >
        <Link to="/auth" search={{ mode: "signup", role: "employer" }} className="fz-split">Partner / Hire Talent<span><FzChevron /></span></Link>
        <Link to="/about" className="fz-ghost">About Fursa</Link>
      </FzPageHero>

      <section className="fz-sec">
        <div className="fz-wrap">
          <p className="fz-eyebrow">Why Fursa</p>
          <h2 className="fz-h2" style={{ maxWidth: "760px" }}>Verified talent with the expertise your AI is missing.</h2>
          <div className="fz-grid" style={{ marginTop: "56px" }}>
            {BENEFITS.map(([n, t, c]) => (
              <article key={n} className="fz-card">
                <p className="fz-num">{n}</p>
                <h3 className="fz-h3" style={{ marginTop: "18px" }}>{t}</h3>
                <p className="fz-body">{c}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="fz-sec" style={{ background: "var(--fz-sage-2)" }}>
        <div className="fz-wrap">
          <p className="fz-eyebrow">How hiring works</p>
          <h2 className="fz-h2" style={{ maxWidth: "760px" }}>From project brief to approved work.</h2>
          <div style={{ marginTop: "56px", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(240px, 100%), 1fr))", gap: "0", borderTop: "1px solid #D5DBD5" }}>
            {STEPS.map(([t, c], i) => (
              <div key={t} style={{ padding: "28px 24px 0 0" }}>
                <p className="fz-num">{i + 1}.</p>
                <h3 className="fz-h3" style={{ marginTop: "14px" }}>{t}</h3>
                <p className="fz-body">{c}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="fz-sec">
        <div className="fz-wrap fz-grid">
          <article className="fz-card" style={{ padding: "40px" }}>
            <div className="fz-icon"><Building2 size={20} strokeWidth={1.8} /></div>
            <h3 className="fz-h3" style={{ marginTop: "20px", fontSize: "26px" }}>Employers &amp; organizations</h3>
            <p className="fz-body">Connect with workers prepared for AI evaluation, data quality, safety, and other emerging remote roles. Evaluate talent on demonstrated ability, professional expertise, and work performance.</p>
            <div style={{ marginTop: "24px" }}>
              <Link to="/auth" search={{ mode: "signup", role: "employer" }} className="fz-split">Create an employer account<span><FzChevron /></span></Link>
            </div>
          </article>
          <article className="fz-card" style={{ padding: "40px" }}>
            <div className="fz-icon"><ShieldCheck size={20} strokeWidth={1.8} /></div>
            <h3 className="fz-h3" style={{ marginTop: "20px", fontSize: "26px" }}>Trusted partners</h3>
            <p className="fz-body">Support women on their journey from existing skills to economic opportunity. Approved partners help recruit, privately verify, and guide participants as the platform grows.</p>
            <p style={{ margin: "24px 0 0", fontSize: "14px", color: "#6E7A73" }}>Trusted partner access is granted by invitation.</p>
          </article>
        </div>
      </section>

      <FzCta title="Help build a more capable, inclusive workforce." lead="Skills development, trusted verification and work readiness, in one place." />
      <FzFooter />
    </main>
  );
}
