import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

/* Building blocks shared by the public pages so they match the homepage design. */

export function FzChevron({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}

export function FzMark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 26 26" aria-hidden="true">
      <rect width="11" height="11" rx="3" fill="var(--fz-forest)" />
      <rect x="14" width="11" height="11" rx="3" fill="#8DC09D" />
      <rect y="14" width="11" height="11" rx="3" fill="var(--fz-forest)" />
      <rect x="14" y="14" width="11" height="11" rx="3" fill="var(--fz-forest)" />
    </svg>
  );
}

export function FzCheck() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--fz-gold)" strokeWidth="2" aria-hidden="true" style={{ flex: "0 0 auto", marginTop: "2px" }}>
      <path d="M5 12l4 4 10-10" />
    </svg>
  );
}

export function FzGirih() {
  return (
    <svg aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
      <defs>
        <pattern id="fzGirih" width="96" height="96" patternUnits="userSpaceOnUse">
          <path d="M48,8 L60,36 L88,48 L60,60 L48,88 L36,60 L8,48 L36,36Z M20,20 L76,20 L76,76 L20,76Z" fill="none" stroke="#F6F5F1" strokeOpacity=".06" strokeWidth="1.2" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#fzGirih)" />
    </svg>
  );
}

export function FzPageHero({ eyebrow, title, lead, children }: { eyebrow: string; title: ReactNode; lead: string; children?: ReactNode }) {
  return (
    <header className="fz-page-hero">
      <div className="fz-wrap" style={{ position: "relative", zIndex: 1, paddingTop: "110px", paddingBottom: "100px" }}>
        <p className="fz-eyebrow">{eyebrow}</p>
        <h1 className="fz-h1" style={{ maxWidth: "900px" }}>{title}</h1>
        <p className="fz-lead">{lead}</p>
        {children && <div style={{ marginTop: "34px", display: "flex", flexWrap: "wrap", gap: "14px", alignItems: "center" }}>{children}</div>}
      </div>
    </header>
  );
}

export function FzPrivacyBand() {
  const items = [
    ["Verified by trusted partners", "Organizations you already know confirm who you are."],
    ["Skills, not personal details", "Employers see what you can do, not your name, photo, or location."],
    ["Paid to a wallet you control", "Receive earnings in Bitcoin, with no bank account required."],
  ] as const;
  return (
    <section className="fz-band fz-sec">
      <FzGirih />
      <div className="fz-wrap" style={{ position: "relative", display: "flex", flexWrap: "wrap", gap: "56px", alignItems: "flex-end", justifyContent: "space-between" }}>
        <div style={{ flex: "1 1 min(560px, 100%)" }}>
          <p className="fz-eyebrow">Opportunity, without compromise</p>
          <h2 className="fz-h1">Private identity.<br /><span className="fz-gold">Verified ability.</span></h2>
          <p className="fz-lead">Your talent should open doors, not put your privacy at risk. Fursa is built around trusted verification and skills-first opportunity.</p>
        </div>
        <div style={{ flex: "1 1 min(340px, 100%)", maxWidth: "440px", display: "flex", flexDirection: "column", gap: "18px" }}>
          {items.map(([t, c]) => (
            <div key={t} className="fz-band-card">
              <FzCheck />
              <div>
                <p style={{ margin: 0, fontSize: "17px", fontWeight: 500 }}>{t}</p>
                <p style={{ margin: "4px 0 0", fontSize: "15px", lineHeight: 1.5, color: "#C9DDD0" }}>{c}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function FzCta({ title, lead }: { title: string; lead: string }) {
  return (
    <section className="fz-sec">
      <div className="fz-wrap">
        <div className="fz-panel" style={{ textAlign: "center" }}>
          <p className="fz-eyebrow">Progress starts with a first step</p>
          <h2 className="fz-h2" style={{ maxWidth: "820px", margin: "0 auto" }}>{title}</h2>
          <p className="fz-lead" style={{ margin: "18px auto 0" }}>{lead}</p>
          <div style={{ marginTop: "32px", display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "14px" }}>
            <Link to="/auth" search={{ mode: "signup", role: "worker" }} className="fz-split fz-dark">Join Fursa<span><FzChevron /></span></Link>
            <Link to="/partners" className="fz-ghost">Partner with Fursa</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export function FzFooter() {
  return (
    <footer style={{ padding: "56px 0 64px", borderTop: "1px solid var(--fz-line)" }}>
      <div className="fz-wrap" style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: "32px" }}>
        <div>
          <Link to="/" style={{ display: "flex", alignItems: "center", gap: "10px", textDecoration: "none" }} aria-label="Fursa home">
            <FzMark />
            <span style={{ fontSize: "26px", fontWeight: 600, letterSpacing: "-0.8px" }}>fursa.</span>
          </Link>
          <p style={{ margin: "10px 0 0", fontSize: "15px", color: "var(--fz-muted)" }}>A world of ability. A future of opportunity.</p>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "28px", fontSize: "15px", color: "#3F4C45" }}>
          <Link to="/pathways" style={{ textDecoration: "none" }}>Pathways</Link>
          <Link to="/about" style={{ textDecoration: "none" }}>About Fursa</Link>
          <Link to="/partners" style={{ textDecoration: "none" }}>Partner with us</Link>
          <span style={{ color: "#6E7A73" }}>An initiative by <a href="https://digitalcitizenfund.org/" target="_blank" rel="noopener noreferrer" style={{ textDecoration: "underline", textUnderlineOffset: "3px" }}>Digital Citizen Fund</a> · © 2026 Fursa</span>
        </div>
      </div>
    </footer>
  );
}
