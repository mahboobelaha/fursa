import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import heroBg from "@/assets/fursa-hero-background.webp.asset.json";
import closingBg from "@/assets/fursa-closing-background.webp.asset.json";
import { pageHead } from "@/lib/metadata";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Fursa — From learning to earning",
      "Fursa helps women develop essential AI skills, build job-ready expertise, and access meaningful work and financial independence.",
    ),
  component: Index,
});

/* Layout, copy and styling mirror the approved reference design (fursa-homepage.html). */

function Chevron({ color, size = 14 }: { color: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2" aria-hidden="true">
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}

function HomeNav() {
  const [open, setOpen] = useState(false);
  const anchors = [
    ["#how", "How it works"],
    ["#pathways", "Our pathways"],
    ["#organizations", "For organizations"],
    ["#about", "About Fursa"],
  ] as const;
  return (
    <nav aria-label="Main" className="fz-x fz-nav" style={{ position: "relative", zIndex: 3, maxWidth: "1280px", margin: "0 auto", padding: "26px 48px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "20px", color: "#FFFFFF" }}>
      <div className="fz-desktop" style={{ display: "flex", flexWrap: "wrap", gap: "28px", fontSize: "15px", flex: "1 1 340px" }}>
        {anchors.map(([href, label]) => (
          <a key={href} href={href} style={{ textDecoration: "none" }}>{label}</a>
        ))}
      </div>
      <Link to="/" aria-label="Fursa home" style={{ display: "flex", alignItems: "center", gap: "10px", textDecoration: "none", flex: "0 0 auto" }}>
        <svg width="24" height="24" viewBox="0 0 26 26" aria-hidden="true"><rect width="11" height="11" rx="3" fill="#FFFFFF" /><rect x="14" width="11" height="11" rx="3" fill="#B9DCC4" /><rect y="14" width="11" height="11" rx="3" fill="#FFFFFF" /><rect x="14" y="14" width="11" height="11" rx="3" fill="#FFFFFF" /></svg>
        <span style={{ fontSize: "28px", fontWeight: 600, letterSpacing: "-0.8px" }}>fursa.</span>
      </Link>
      <div className="fz-desktop" style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: "20px", flex: "1 1 340px", fontSize: "15px" }}>
        <Link to="/auth" style={{ textDecoration: "none" }}>Sign in</Link>
        <Link to="/auth" search={{ mode: "signup", role: "worker" }} style={{ display: "inline-flex", alignItems: "center", gap: "12px", padding: "5px 5px 5px 16px", borderRadius: "12px", background: "#FFFFFF", color: "#101A15", textDecoration: "none", fontWeight: 500 }}>
          Join Fursa
          <span style={{ width: "34px", height: "34px", borderRadius: "9px", background: "#1D5C44", display: "flex", alignItems: "center", justifyContent: "center" }}><Chevron color="#FFFFFF" /></span>
        </Link>
      </div>
      <button type="button" className="fz-mobile" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen((v) => !v)} style={{ background: "rgba(255,255,255,0.14)", border: "1px solid rgba(255,255,255,0.45)", color: "#FFFFFF", borderRadius: "12px", width: "44px", height: "44px", alignItems: "center", justifyContent: "center" }}>
        {open ? <X size={20} /> : <Menu size={20} />}
      </button>
      {open && (
        <div className="fz-mobile-panel" style={{ position: "absolute", top: "88px", left: "20px", right: "20px", background: "#FFFFFF", color: "#101A15", borderRadius: "18px", padding: "18px", boxShadow: "0 20px 50px rgba(0,0,0,0.25)", display: "flex", flexDirection: "column", gap: "4px", fontSize: "16px" }}>
          {anchors.map(([href, label]) => (
            <a key={href} href={href} onClick={() => setOpen(false)} style={{ textDecoration: "none", padding: "12px 8px" }}>{label}</a>
          ))}
          <Link to="/auth" style={{ textDecoration: "none", padding: "12px 8px" }}>Sign in</Link>
          <Link to="/auth" search={{ mode: "signup", role: "worker" }} style={{ marginTop: "6px", textAlign: "center", padding: "14px", borderRadius: "12px", background: "#1D5C44", color: "#FFFFFF", textDecoration: "none", fontWeight: 500 }}>Join Fursa</Link>
        </div>
      )}
    </nav>
  );
}

function Index() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const targets = Array.from(el.querySelectorAll<HTMLElement>("[data-reveal]"));
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("fz-in");
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12 },
    );
    for (const t of targets) {
      const rect = t.getBoundingClientRect();
      if (rect.top < window.innerHeight) continue;
      t.classList.add("fz-hide");
      io.observe(t);
    }
    return () => io.disconnect();
  }, []);

  return (
    <div ref={root} className="fz-motion fz-home" style={{ fontFamily: "var(--font-home)", color: "#101A15", background: "#F6F5F1", overflow: "hidden" }}>
      {/* HERO */}
      <header className="fz-hero" style={{ position: "relative", height: "max(720px, min(900px, 100svh))", overflow: "hidden", background: "#24527C" }}>
        <img className="fz-zoom" src={heroBg.url} alt="" aria-hidden="true" fetchPriority="high" decoding="async" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: "right center" }} />
        <div aria-hidden="true" className="fz-shade" style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg, rgba(8,25,42,0.6) 0%, rgba(8,25,42,0) 55%)" }} />
        <div aria-hidden="true" style={{ position: "absolute", left: 0, right: 0, top: 0, height: "180px", background: "linear-gradient(180deg, rgba(11,34,54,0.35), rgba(11,34,54,0))" }} />
        <div aria-hidden="true" className="fz-fade" style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "200px", background: "linear-gradient(180deg, rgba(246,245,241,0), #F6F5F1)" }} />
        <HomeNav />
        <div className="fz-hero-copy" style={{ position: "absolute", zIndex: "2", left: 0, right: 0, bottom: "170px" }}>
        <div className="fz-x" style={{ maxWidth: "1280px", margin: "0 auto", padding: "0 48px", color: "#FFFFFF" }}>
        <h1 className="fz-r1" style={{ margin: 0, fontWeight: "400", fontSize: "clamp(52px, 6.2vw, 88px)", lineHeight: "1.04", letterSpacing: "-0.035em", maxWidth: "820px" }}>From learning<br /><span style={{ color: "#F4DBA2" }}>to earning.</span></h1>
        <p className="fz-r2" style={{ margin: "26px 0 0", maxWidth: "540px", fontSize: "19px", lineHeight: "1.55", fontWeight: "300", color: "#F1F4F2" }}>Fursa helps women develop essential AI skills, build job-ready expertise, and access meaningful work and financial independence.</p>
        <div className="fz-r3" style={{ marginTop: "34px", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "14px" }}>
        <Link to="/auth" search={{ mode: "signup", role: "worker" }} style={{ display: "inline-flex", alignItems: "center", gap: "18px", padding: "6px 6px 6px 24px", borderRadius: "14px", background: "#FFFFFF", color: "#101A15", textDecoration: "none", fontSize: "17px", fontWeight: "500", boxShadow: "0 12px 34px rgba(0,0,0,0.2)" }}>Join Fursa<span style={{ width: "48px", height: "48px", borderRadius: "10px", background: "#1D5C44", display: "flex", alignItems: "center", justifyContent: "center" }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2.2" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg></span></Link>
        <a href="#organizations" style={{ display: "inline-flex", alignItems: "center", minHeight: "60px", padding: "0 24px", borderRadius: "14px", background: "rgba(255,255,255,0.14)", border: "1px solid rgba(255,255,255,0.45)", color: "#FFFFFF", textDecoration: "none", fontSize: "17px", fontWeight: "500" }}>Partner / Hire Talent</a>
        </div>
        <p className="fz-r3" style={{ margin: "22px 0 0", display: "flex", alignItems: "center", gap: "10px", fontSize: "14px", color: "#E5ECE8" }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#E5ECE8" strokeWidth="1.8" aria-hidden="true"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><path d="M8.5 12l2.5 2.5 4.5-5" /></svg>Private identity. Verified ability.</p>
        </div>
        </div>

      </header>

      {/* STRIP */}
      <div style={{ borderBottom: "1px solid #E2E3DD", background: "#F6F5F1" }}>
      <div className="fz-x" style={{ maxWidth: "1280px", margin: "0 auto", padding: "26px 48px", display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: "16px 40px", fontSize: "15px", color: "#45524B" }}>
      <span style={{ display: "flex", alignItems: "center", gap: "10px" }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1D5C44" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></svg>Starting in Afghanistan. Built for a global future.</span>
      <span>An initiative by Digital Citizen Fund</span>
      <span style={{ display: "flex", alignItems: "center", gap: "10px" }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1D5C44" strokeWidth="1.8" aria-hidden="true"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" /></svg>AI skills. Verified talent. Economic freedom.</span>
      </div>
      </div>

      {/* HOW IT WORKS */}
      <section data-reveal="" id="how" className="fz-x" style={{ padding: "130px 48px" }}>
      <div style={{ maxWidth: "1280px", margin: "0 auto" }}>
      <p style={{ margin: "0 0 18px", fontSize: "13px", letterSpacing: "2.4px", textTransform: "uppercase", color: "#1D5C44", fontWeight: "600" }}>Your next chapter starts here</p>
      <h2 style={{ margin: 0, fontWeight: "400", fontSize: "clamp(40px, 4.6vw, 64px)", lineHeight: "1.05", letterSpacing: "-0.03em" }}>Your skills. A clear path forward.</h2>
      <p style={{ margin: "18px 0 0", fontSize: "19px", color: "#5A665F" }}>More than learning. More than a job board. A bridge to real opportunity.</p>
      <div style={{ marginTop: "64px", display: "flex", flexWrap: "wrap", gap: "64px", alignItems: "center" }}>
      <div style={{ flex: "1 1 min(420px, 100%)", display: "flex", flexDirection: "column", borderLeft: "1px solid #DCDED8" }}>

      <div style={{ padding: "20px 0 20px 32px", borderLeft: "2px solid #1D5C44", marginLeft: "-1px" }}>
      <h3 style={{ margin: 0, fontWeight: "500", fontSize: "30px", letterSpacing: "-0.02em", color: "#101A15" }}>1.&#160;&#160;Learn</h3>
      <p style={{ margin: "10px 0 0", fontSize: "16px", lineHeight: "1.55", color: "#5A665F", maxWidth: "440px" }}>Build essential AI skills and learn to use AI tools confidently in your everyday work.</p>
      </div>

      <div style={{ padding: "20px 0 20px 32px", borderLeft: "2px solid transparent", marginLeft: "-1px" }}>
      <h3 style={{ margin: 0, fontWeight: "400", fontSize: "30px", letterSpacing: "-0.02em", color: "#9AA39E" }}>2.&#160;&#160;Prove your skills</h3>
      <p style={{ margin: "10px 0 0", fontSize: "16px", lineHeight: "1.55", color: "#A3ABA6", maxWidth: "440px" }}>Take practical assessments and earn credentials verified by a trusted partner, without exposing your identity.</p>
      </div>

      <div style={{ padding: "20px 0 20px 32px", borderLeft: "2px solid transparent", marginLeft: "-1px" }}>
      <h3 style={{ margin: 0, fontWeight: "400", fontSize: "30px", letterSpacing: "-0.02em", color: "#9AA39E" }}>3.&#160;&#160;Work</h3>
      <p style={{ margin: "10px 0 0", fontSize: "16px", lineHeight: "1.55", color: "#A3ABA6", maxWidth: "440px" }}>Connect with opportunities that value your skills and expertise.</p>
      </div>

      <div style={{ padding: "20px 0 20px 32px", borderLeft: "2px solid transparent", marginLeft: "-1px" }}>
      <h3 style={{ margin: 0, fontWeight: "400", fontSize: "30px", letterSpacing: "-0.02em", color: "#9AA39E" }}>4.&#160;&#160;Earn</h3>
      <p style={{ margin: "10px 0 0", fontSize: "16px", lineHeight: "1.55", color: "#A3ABA6", maxWidth: "440px" }}>Get paid in Bitcoin to a wallet you control, with no bank account needed.</p>
      </div>

      </div>
      <figure style={{ flex: "1 1 min(480px, 100%)", margin: 0, padding: "8px", borderRadius: "30px", background: "linear-gradient(135deg, #CFE3D6, #F2DDB2, #BFD9E6)" }}>
      <svg role="img" aria-label="Painted scene of a lamp-lit desk with a laptop beside an arched window at night, mountains outside" viewBox="0 0 560 480" style={{ width: "100%", height: "auto", display: "block", borderRadius: "23px" }}>
      <defs>
      <linearGradient id="vRoom" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#22433A" /><stop offset="1" stopColor="#16302A" /></linearGradient>
      <linearGradient id="vNight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#143656" /><stop offset=".7" stopColor="#3F6F92" /><stop offset="1" stopColor="#7E9DB3" /></linearGradient>
      <radialGradient id="vLamp"><stop offset="0" stopColor="#FFE3A3" stopOpacity=".95" /><stop offset="1" stopColor="#FFE3A3" stopOpacity="0" /></radialGradient>
      <filter id="vPaint"><feTurbulence type="fractalNoise" baseFrequency=".02" numOctaves="3" seed="2" result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G" /></filter>
      <filter id="vGrain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" /><feColorMatrix type="saturate" values="0" /></filter>
      </defs>
      <rect width="560" height="480" fill="url(#vRoom)" />
      <g filter="url(#vPaint)">
      <path d="M190,320 L190,150 C190,95 230,58 280,58 C330,58 370,95 370,150 L370,320Z" fill="url(#vNight)" />
      <circle cx="336" cy="112" r="15" fill="#F8E7BC" />
      <path d="M190,292 L236,246 L276,270 L326,224 L370,256 L370,320 L190,320Z" fill="#2B4C5E" />
      <path d="M190,306 L250,282 L300,296 L370,280 L370,320 L190,320Z" fill="#21404C" />
      <path d="M190,150 C190,95 230,58 280,58 C330,58 370,95 370,150 L370,320 L190,320Z" fill="none" stroke="#D3A46A" strokeWidth="11" />
      <line x1="280" y1="60" x2="280" y2="320" stroke="#D3A46A" strokeWidth="5" />
      </g>
      <circle cx="228" cy="96" r="1.6" fill="#FFF3D1" /><circle cx="318" cy="84" r="1.3" fill="#FFF3D1" /><circle cx="300" cy="140" r="1.4" fill="#FFF3D1" /><circle cx="244" cy="160" r="1.1" fill="#FFF3D1" />
      <circle cx="138" cy="292" r="180" fill="url(#vLamp)" />
      <g filter="url(#vPaint)">
      <rect x="0" y="366" width="560" height="114" fill="#83573A" />
      <rect x="0" y="362" width="560" height="9" fill="#A57048" />
      <path d="M118,362 L130,244 L146,244 L158,362Z" fill="#355A47" />
      <path d="M100,244 L176,244 L159,198 L117,198Z" fill="#F5D89A" />
      <path d="M226,362 L248,332 L372,332 L396,362Z" fill="#DCD6C8" />
      <rect x="256" y="282" width="110" height="52" rx="5" fill="#ECE7DB" />
      <rect x="262" y="288" width="98" height="40" rx="3" fill="#A9DDCB" />
      <path d="M420,362 C432,334 452,334 474,362Z" fill="#EFE7D4" />
      <path d="M474,362 L480,326 L492,326 L496,362Z" fill="#C0714A" />
      <path d="M486,326 C474,302 478,284 487,276 C494,292 498,308 486,326Z" fill="#6FA25C" />
      </g>
      <rect width="560" height="480" filter="url(#vGrain)" opacity=".08" style={{ mixBlendMode: "overlay" }} />
      </svg>
      </figure>
      </div>
      </div>
      </section>

      {/* AI ESSENTIALS */}
      <section data-reveal="" id="essentials" className="fz-x" style={{ padding: "0 48px 130px" }}>
      <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "clamp(28px, 5vw, 64px)", borderRadius: "32px", background: "#E6EEE8", display: "flex", flexWrap: "wrap", gap: "56px", alignItems: "center" }}>
      <div style={{ flex: "1 1 min(380px, 100%)" }}>
      <p style={{ margin: "0 0 18px", fontSize: "13px", letterSpacing: "2.4px", textTransform: "uppercase", color: "#1D5C44", fontWeight: "600" }}>Foundation: AI essentials</p>
      <h2 style={{ margin: 0, fontWeight: "400", fontSize: "clamp(36px, 4vw, 54px)", lineHeight: "1.06", letterSpacing: "-0.03em" }}>AI skills for the next generation of work.</h2>
      <p style={{ margin: "20px 0 0", fontSize: "18px", lineHeight: "1.6", color: "#4D5A53" }}>Develop the knowledge and practical skills to use AI confidently, integrate AI tools into everyday work, and adapt to an evolving global workforce. Already confident with AI? Show what you know and move straight to a career pathway.</p>
      </div>
      <div style={{ flex: "1 1 min(520px, 100%)", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(230px, 100%), 1fr))", gap: "16px" }}>

      <div style={{ padding: "24px", borderRadius: "20px", background: "#FFFFFF", boxShadow: "0 10px 30px rgba(16,26,21,0.05)" }}>
      <div style={{ width: "40px", height: "40px", borderRadius: "11px", background: "#E6EEE8", display: "flex", alignItems: "center", justifyContent: "center" }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1D5C44" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 5h16v11H8l-4 4zM8 9h8M8 12h5" /></svg></div>
      <h3 style={{ margin: "18px 0 0", fontSize: "19px", fontWeight: "500", letterSpacing: "-0.01em" }}>AI literacy &amp; tools</h3>
      <p style={{ margin: "8px 0 0", fontSize: "15px", lineHeight: "1.55", color: "#5A665F" }}>Understand AI and learn to work effectively with AI assistants and essential tools.</p>
      </div>

      <div style={{ padding: "24px", borderRadius: "20px", background: "#FFFFFF", boxShadow: "0 10px 30px rgba(16,26,21,0.05)" }}>
      <div style={{ width: "40px", height: "40px", borderRadius: "11px", background: "#E6EEE8", display: "flex", alignItems: "center", justifyContent: "center" }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1D5C44" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4" /></svg></div>
      <h3 style={{ margin: "18px 0 0", fontSize: "19px", fontWeight: "500", letterSpacing: "-0.01em" }}>Research &amp; communication</h3>
      <p style={{ margin: "8px 0 0", fontSize: "15px", lineHeight: "1.55", color: "#5A665F" }}>Use AI for research, writing, translation, and professional communication.</p>
      </div>

      <div style={{ padding: "24px", borderRadius: "20px", background: "#FFFFFF", boxShadow: "0 10px 30px rgba(16,26,21,0.05)" }}>
      <div style={{ width: "40px", height: "40px", borderRadius: "11px", background: "#E6EEE8", display: "flex", alignItems: "center", justifyContent: "center" }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1D5C44" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg></div>
      <h3 style={{ margin: "18px 0 0", fontSize: "19px", fontWeight: "500", letterSpacing: "-0.01em" }}>Productivity &amp; problem-solving</h3>
      <p style={{ margin: "8px 0 0", fontSize: "15px", lineHeight: "1.55", color: "#5A665F" }}>Integrate AI into everyday tasks, workflows, and decision-making.</p>
      </div>

      <div style={{ padding: "24px", borderRadius: "20px", background: "#FFFFFF", boxShadow: "0 10px 30px rgba(16,26,21,0.05)" }}>
      <div style={{ width: "40px", height: "40px", borderRadius: "11px", background: "#E6EEE8", display: "flex", alignItems: "center", justifyContent: "center" }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1D5C44" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5" /></svg></div>
      <h3 style={{ margin: "18px 0 0", fontSize: "19px", fontWeight: "500", letterSpacing: "-0.01em" }}>Responsible AI</h3>
      <p style={{ margin: "8px 0 0", fontSize: "15px", lineHeight: "1.55", color: "#5A665F" }}>Understand accuracy, bias, privacy, safety, and the importance of human judgment.</p>
      </div>

      </div>
      </div>
      </section>

      {/* PATHWAYS */}
      <section data-reveal="" id="pathways" className="fz-x" style={{ padding: "120px 48px 130px", background: "#ECEFEA" }}>
      <div style={{ maxWidth: "1280px", margin: "0 auto" }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: "24px", marginBottom: "52px" }}>
      <div style={{ maxWidth: "680px" }}>
      <p style={{ margin: "0 0 18px", fontSize: "13px", letterSpacing: "2.4px", textTransform: "uppercase", color: "#1D5C44", fontWeight: "600" }}>Career pathways</p>
      <h2 style={{ margin: 0, fontWeight: "400", fontSize: "clamp(40px, 4.6vw, 64px)", lineHeight: "1.05", letterSpacing: "-0.03em" }}>Turn your skills into opportunity.</h2>
      <p style={{ margin: "18px 0 0", fontSize: "18px", lineHeight: "1.6", color: "#5A665F" }}>Build specialized expertise through job-focused training, practical assessments, and verified credentials, and connect with employers offering paid digital work.</p>
      </div>
      <Link to="/pathways" style={{ display: "inline-flex", alignItems: "center", gap: "14px", padding: "5px 5px 5px 20px", borderRadius: "12px", background: "#101A15", color: "#FFFFFF", textDecoration: "none", fontSize: "15px", fontWeight: "500" }}>Explore your potential<span style={{ width: "40px", height: "40px", borderRadius: "9px", background: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "center" }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#101A15" strokeWidth="2.2" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg></span></Link>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", justifyContent: "space-between", gap: "8px 24px", marginBottom: "24px", paddingTop: "28px", borderTop: "1px solid #D5DBD5" }}><h3 style={{ margin: 0, fontSize: "26px", fontWeight: "500", letterSpacing: "-0.02em" }}>Our first career pathway: AI Evaluation Specialist</h3><p style={{ margin: 0, fontSize: "16px", color: "#5A665F" }}>Human talent. Better AI.</p></div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(420px, 100%), 1fr))", gap: "20px" }}>

      <div style={{ padding: "1.5px", borderRadius: "22px", background: "linear-gradient(135deg, #1D5C44, #D9A441, #7BB6CF)" }}>
      <div style={{ height: "100%", boxSizing: "border-box", background: "#FFFFFF", borderRadius: "21px", padding: "28px 28px 24px", display: "flex", flexDirection: "column", gap: "12px", boxShadow: "0 14px 40px rgba(16,26,21,0.05)" }}>
      <p style={{ margin: 0, fontSize: "14px", color: "#6E7A73" }}>Skill area 01</p>
      <h3 style={{ margin: 0, fontSize: "24px", fontWeight: "500", letterSpacing: "-0.02em" }}>AI response evaluation</h3>
      <p style={{ margin: 0, fontSize: "16px", lineHeight: "1.55", color: "#5A665F" }}>Evaluate accuracy, relevance, and the quality of AI-generated responses.</p>
      <p style={{ margin: "8px 0 0", fontSize: "14px", color: "#6E7A73" }}>Skills</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
      <span style={{ padding: "8px 12px", borderRadius: "8px", background: "#F0F2EF", fontSize: "14px", color: "#26342D" }}>Dari</span><span style={{ padding: "8px 12px", borderRadius: "8px", background: "#F0F2EF", fontSize: "14px", color: "#26342D" }}>English</span><span style={{ padding: "8px 12px", borderRadius: "8px", background: "#F0F2EF", fontSize: "14px", color: "#26342D" }}>Critical thinking</span>
      </div>
      <div style={{ marginTop: "auto", paddingTop: "18px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <span style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "15px", fontWeight: "500" }}><svg width="16" height="16" viewBox="0 0 24 24" fill="#D9A441" aria-hidden="true"><path d="M13 2L4 14h7l-1 8 9-12h-7z" /></svg>Paid in Bitcoin</span>
      <Link to="/pathways" aria-label="View pathway" style={{ width: "48px", height: "48px", borderRadius: "12px", border: "1px solid #E1E4DF", display: "flex", alignItems: "center", justifyContent: "center", background: "#FFFFFF" }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#101A15" strokeWidth="1.8" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg></Link>
      </div>
      </div>
      </div>

      <div style={{ padding: "1.5px", borderRadius: "22px", background: "#E3E6E0" }}>
      <div style={{ height: "100%", boxSizing: "border-box", background: "#FFFFFF", borderRadius: "21px", padding: "28px 28px 24px", display: "flex", flexDirection: "column", gap: "12px", boxShadow: "0 14px 40px rgba(16,26,21,0.05)" }}>
      <p style={{ margin: 0, fontSize: "14px", color: "#6E7A73" }}>Skill area 02</p>
      <h3 style={{ margin: 0, fontSize: "24px", fontWeight: "500", letterSpacing: "-0.02em" }}>Reasoning &amp; data quality</h3>
      <p style={{ margin: 0, fontSize: "16px", lineHeight: "1.55", color: "#5A665F" }}>Test reasoning, identify errors, and help build better, more reliable data.</p>
      <p style={{ margin: "8px 0 0", fontSize: "14px", color: "#6E7A73" }}>Skills</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
      <span style={{ padding: "8px 12px", borderRadius: "8px", background: "#F0F2EF", fontSize: "14px", color: "#26342D" }}>Logic</span><span style={{ padding: "8px 12px", borderRadius: "8px", background: "#F0F2EF", fontSize: "14px", color: "#26342D" }}>Attention to detail</span><span style={{ padding: "8px 12px", borderRadius: "8px", background: "#F0F2EF", fontSize: "14px", color: "#26342D" }}>+2</span>
      </div>
      <div style={{ marginTop: "auto", paddingTop: "18px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <span style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "15px", fontWeight: "500" }}><svg width="16" height="16" viewBox="0 0 24 24" fill="#D9A441" aria-hidden="true"><path d="M13 2L4 14h7l-1 8 9-12h-7z" /></svg>Paid in Bitcoin</span>
      <Link to="/pathways" aria-label="View pathway" style={{ width: "48px", height: "48px", borderRadius: "12px", border: "1px solid #E1E4DF", display: "flex", alignItems: "center", justifyContent: "center", background: "#FFFFFF" }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#101A15" strokeWidth="1.8" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg></Link>
      </div>
      </div>
      </div>

      <div style={{ padding: "1.5px", borderRadius: "22px", background: "#E3E6E0" }}>
      <div style={{ height: "100%", boxSizing: "border-box", background: "#FFFFFF", borderRadius: "21px", padding: "28px 28px 24px", display: "flex", flexDirection: "column", gap: "12px", boxShadow: "0 14px 40px rgba(16,26,21,0.05)" }}>
      <p style={{ margin: 0, fontSize: "14px", color: "#6E7A73" }}>Skill area 03</p>
      <h3 style={{ margin: 0, fontSize: "24px", fontWeight: "500", letterSpacing: "-0.02em" }}>Safety &amp; human judgment</h3>
      <p style={{ margin: 0, fontSize: "16px", lineHeight: "1.55", color: "#5A665F" }}>Bring thoughtful judgment to AI safety and responsible technology.</p>
      <p style={{ margin: "8px 0 0", fontSize: "14px", color: "#6E7A73" }}>Skills</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
      <span style={{ padding: "8px 12px", borderRadius: "8px", background: "#F0F2EF", fontSize: "14px", color: "#26342D" }}>Cultural context</span><span style={{ padding: "8px 12px", borderRadius: "8px", background: "#F0F2EF", fontSize: "14px", color: "#26342D" }}>Safety review</span>
      </div>
      <div style={{ marginTop: "auto", paddingTop: "18px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <span style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "15px", fontWeight: "500" }}><svg width="16" height="16" viewBox="0 0 24 24" fill="#D9A441" aria-hidden="true"><path d="M13 2L4 14h7l-1 8 9-12h-7z" /></svg>Paid in Bitcoin</span>
      <Link to="/pathways" aria-label="View pathway" style={{ width: "48px", height: "48px", borderRadius: "12px", border: "1px solid #E1E4DF", display: "flex", alignItems: "center", justifyContent: "center", background: "#FFFFFF" }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#101A15" strokeWidth="1.8" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg></Link>
      </div>
      </div>
      </div>

      <div style={{ padding: "1.5px", borderRadius: "22px", background: "#E3E6E0" }}>
      <div style={{ height: "100%", boxSizing: "border-box", background: "#FFFFFF", borderRadius: "21px", padding: "28px 28px 24px", display: "flex", flexDirection: "column", gap: "12px", boxShadow: "0 14px 40px rgba(16,26,21,0.05)" }}>
      <p style={{ margin: 0, fontSize: "14px", color: "#6E7A73" }}>Skill area 04</p>
      <h3 style={{ margin: 0, fontSize: "24px", fontWeight: "500", letterSpacing: "-0.02em" }}>Professional &amp; regional expertise</h3>
      <p style={{ margin: 0, fontSize: "16px", lineHeight: "1.55", color: "#5A665F" }}>Contribute the cultural knowledge and professional experience AI needs.</p>
      <p style={{ margin: "8px 0 0", fontSize: "14px", color: "#6E7A73" }}>Skills</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
      <span style={{ padding: "8px 12px", borderRadius: "8px", background: "#F0F2EF", fontSize: "14px", color: "#26342D" }}>Pashto</span><span style={{ padding: "8px 12px", borderRadius: "8px", background: "#F0F2EF", fontSize: "14px", color: "#26342D" }}>Regional knowledge</span><span style={{ padding: "8px 12px", borderRadius: "8px", background: "#F0F2EF", fontSize: "14px", color: "#26342D" }}>+3</span>
      </div>
      <div style={{ marginTop: "auto", paddingTop: "18px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <span style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "15px", fontWeight: "500" }}><svg width="16" height="16" viewBox="0 0 24 24" fill="#D9A441" aria-hidden="true"><path d="M13 2L4 14h7l-1 8 9-12h-7z" /></svg>Paid in Bitcoin</span>
      <Link to="/pathways" aria-label="View pathway" style={{ width: "48px", height: "48px", borderRadius: "12px", border: "1px solid #E1E4DF", display: "flex", alignItems: "center", justifyContent: "center", background: "#FFFFFF" }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#101A15" strokeWidth="1.8" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg></Link>
      </div>
      </div>
      </div>

      </div>
      <p style={{ margin: "32px 0 0", display: "flex", alignItems: "center", gap: "10px", fontSize: "15px", color: "#45524B" }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1D5C44" strokeWidth="2" aria-hidden="true"><path d="M3 12l4 4 6-8M11 16l2 0 8-8" /></svg>Additional career pathways will be introduced as employment opportunities evolve.</p>
      </div>
      </section>

      {/* PRIVACY */}
      <section data-reveal="" className="fz-x" style={{ position: "relative", padding: "130px 48px", background: "#1D5C44", color: "#F6F5F1", overflow: "hidden" }}>
      <svg aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
      <defs><pattern id="pGirih" width="96" height="96" patternUnits="userSpaceOnUse"><path d="M48,8 L60,36 L88,48 L60,60 L48,88 L36,60 L8,48 L36,36Z M20,20 L76,20 L76,76 L20,76Z" fill="none" stroke="#F6F5F1" strokeOpacity=".06" strokeWidth="1.2" /></pattern></defs>
      <rect width="100%" height="100%" fill="url(#pGirih)" />
      </svg>
      <div style={{ position: "relative", maxWidth: "1280px", margin: "0 auto", display: "flex", flexWrap: "wrap", gap: "56px", alignItems: "flex-end", justifyContent: "space-between" }}>
      <div style={{ flex: "1 1 min(560px, 100%)" }}>
      <p style={{ margin: "0 0 22px", fontSize: "13px", letterSpacing: "2.4px", textTransform: "uppercase", color: "#B9DCC4", fontWeight: "600" }}>Opportunity, without compromise</p>
      <h2 style={{ margin: 0, fontWeight: "400", fontSize: "clamp(48px, 5.8vw, 84px)", lineHeight: "1.02", letterSpacing: "-0.035em" }}>Private identity.<br /><span style={{ color: "#F4DBA2" }}>Verified ability.</span></h2>
      <p style={{ margin: "28px 0 0", maxWidth: "560px", fontSize: "18px", lineHeight: "1.6", color: "#D5E5DA" }}>Your talent should open doors, not put your privacy at risk. Fursa is built around trusted verification and skills-first opportunity.</p>
      </div>
      <div style={{ flex: "1 1 min(340px, 100%)", maxWidth: "440px", display: "flex", flexDirection: "column", gap: "18px" }}>

      <div style={{ display: "flex", gap: "14px", alignItems: "flex-start", padding: "18px 20px", borderRadius: "16px", background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.12)" }}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#F4DBA2" strokeWidth="2" aria-hidden="true" style={{ flex: "0 0 auto", marginTop: "2px" }}><path d="M5 12l4 4 10-10" /></svg>
      <div><p style={{ margin: 0, fontSize: "17px", fontWeight: "500" }}>Verified by trusted partners</p><p style={{ margin: "4px 0 0", fontSize: "15px", lineHeight: "1.5", color: "#C9DDD0" }}>Organizations you already know confirm who you are.</p></div>
      </div>

      <div style={{ display: "flex", gap: "14px", alignItems: "flex-start", padding: "18px 20px", borderRadius: "16px", background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.12)" }}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#F4DBA2" strokeWidth="2" aria-hidden="true" style={{ flex: "0 0 auto", marginTop: "2px" }}><path d="M5 12l4 4 10-10" /></svg>
      <div><p style={{ margin: 0, fontSize: "17px", fontWeight: "500" }}>Skills, not personal details</p><p style={{ margin: "4px 0 0", fontSize: "15px", lineHeight: "1.5", color: "#C9DDD0" }}>Employers see what you can do, not your name, photo, or location.</p></div>
      </div>

      <div style={{ display: "flex", gap: "14px", alignItems: "flex-start", padding: "18px 20px", borderRadius: "16px", background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.12)" }}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#F4DBA2" strokeWidth="2" aria-hidden="true" style={{ flex: "0 0 auto", marginTop: "2px" }}><path d="M5 12l4 4 10-10" /></svg>
      <div><p style={{ margin: 0, fontSize: "17px", fontWeight: "500" }}>Paid to a wallet you control</p><p style={{ margin: "4px 0 0", fontSize: "15px", lineHeight: "1.5", color: "#C9DDD0" }}>Receive earnings in Bitcoin, with no bank account required.</p></div>
      </div>

      </div>
      </div>
      </section>

      {/* ORGANIZATIONS */}
      <section data-reveal="" id="organizations" className="fz-x" style={{ padding: "130px 48px" }}>
      <div style={{ maxWidth: "1280px", margin: "0 auto" }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: "24px", marginBottom: "56px" }}>
      <div style={{ maxWidth: "720px" }}>
      <p style={{ margin: "0 0 18px", fontSize: "13px", letterSpacing: "2.4px", textTransform: "uppercase", color: "#1D5C44", fontWeight: "600" }}>For organizations</p>
      <h2 style={{ margin: 0, fontWeight: "400", fontSize: "clamp(38px, 4.4vw, 60px)", lineHeight: "1.06", letterSpacing: "-0.03em" }}>Verified talent with the expertise your AI is missing.</h2>
      <p style={{ margin: "18px 0 0", fontSize: "18px", lineHeight: "1.6", color: "#5A665F" }}>Work with women who bring language, cultural, and professional knowledge, assessed and verified before they join your project.</p>
      </div>
      <Link to="/auth" search={{ mode: "signup", role: "employer" }} style={{ display: "inline-flex", alignItems: "center", gap: "14px", padding: "5px 5px 5px 20px", borderRadius: "12px", background: "#1D5C44", color: "#FFFFFF", textDecoration: "none", fontSize: "15px", fontWeight: "500" }}>Partner / Hire Talent<span style={{ width: "40px", height: "40px", borderRadius: "9px", background: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "center" }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1D5C44" strokeWidth="2.2" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg></span></Link>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(280px, 100%), 1fr))", gap: "20px" }}>

      <div style={{ padding: "30px 28px", borderRadius: "22px", background: "#FFFFFF", border: "1px solid #E6E7E1" }}>
      <p style={{ margin: 0, fontSize: "15px", color: "#1D5C44", fontWeight: "600" }}>01</p>
      <h3 style={{ margin: "18px 0 0", fontSize: "22px", fontWeight: "500", letterSpacing: "-0.02em" }}>Verified ability</h3>
      <p style={{ margin: "10px 0 0", fontSize: "16px", lineHeight: "1.55", color: "#5A665F" }}>Every contributor is assessed on real tasks and verified by a trusted partner.</p>
      </div>

      <div style={{ padding: "30px 28px", borderRadius: "22px", background: "#FFFFFF", border: "1px solid #E6E7E1" }}>
      <p style={{ margin: 0, fontSize: "15px", color: "#1D5C44", fontWeight: "600" }}>02</p>
      <h3 style={{ margin: "18px 0 0", fontSize: "22px", fontWeight: "500", letterSpacing: "-0.02em" }}>Multilingual expertise</h3>
      <p style={{ margin: "10px 0 0", fontSize: "16px", lineHeight: "1.55", color: "#5A665F" }}>Dari, Pashto, English, and more, with the regional context AI often misses.</p>
      </div>

      <div style={{ padding: "30px 28px", borderRadius: "22px", background: "#FFFFFF", border: "1px solid #E6E7E1" }}>
      <p style={{ margin: 0, fontSize: "15px", color: "#1D5C44", fontWeight: "600" }}>03</p>
      <h3 style={{ margin: "18px 0 0", fontSize: "22px", fontWeight: "500", letterSpacing: "-0.02em" }}>Private by design</h3>
      <p style={{ margin: "10px 0 0", fontSize: "16px", lineHeight: "1.55", color: "#5A665F" }}>Hire on skills. Personal details stay protected.</p>
      </div>

      </div>
      </div>
      </section>



      {/* CLOSING */}
      <section id="about" data-reveal="" style={{ position: "relative", height: "640px", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
        <img src={closingBg.url} alt="" aria-hidden="true" loading="lazy" decoding="async" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
        <div className="fz-x" style={{ position: "relative", padding: "0 48px", maxWidth: "860px" }}>
        <p style={{ margin: "0 0 22px", fontSize: "13px", letterSpacing: "2.4px", textTransform: "uppercase", color: "#1D5C44", fontWeight: "600" }}>Progress starts with a first step</p>
        <h2 style={{ margin: 0, fontWeight: "400", fontSize: "clamp(44px, 5.4vw, 76px)", lineHeight: "1.04", letterSpacing: "-0.035em" }}>A future built on what you can do.</h2>
        <p style={{ margin: "22px 0 0", fontSize: "19px", color: "#3F4C45" }}>Bring your ambition. We'll build the path together.</p>
        <div style={{ marginTop: "36px", display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "14px" }}>
        <Link to="/auth" search={{ mode: "signup", role: "worker" }} style={{ display: "inline-flex", alignItems: "center", gap: "18px", padding: "6px 6px 6px 24px", borderRadius: "14px", background: "#101A15", color: "#FFFFFF", textDecoration: "none", fontSize: "17px", fontWeight: "500" }}>Join Fursa<span style={{ width: "48px", height: "48px", borderRadius: "10px", background: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "center" }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#101A15" strokeWidth="2.2" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg></span></Link>
        <a href="#organizations" style={{ display: "inline-flex", alignItems: "center", minHeight: "60px", padding: "0 24px", borderRadius: "14px", background: "rgba(255,255,255,0.8)", color: "#101A15", textDecoration: "none", fontSize: "17px", fontWeight: "500", border: "1px solid #E2D9C8" }}>Partner with Fursa</a>
        </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="fz-x" style={{ padding: "56px 48px 64px", borderTop: "1px solid #E2E3DD" }}>
      <div style={{ maxWidth: "1280px", margin: "0 auto", display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: "32px" }}>
      <div>
      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
      <svg width="22" height="22" viewBox="0 0 26 26" aria-hidden="true"><rect width="11" height="11" rx="3" fill="#1D5C44" /><rect x="14" width="11" height="11" rx="3" fill="#8DC09D" /><rect y="14" width="11" height="11" rx="3" fill="#1D5C44" /><rect x="14" y="14" width="11" height="11" rx="3" fill="#1D5C44" /></svg>
      <span style={{ fontSize: "26px", fontWeight: "600", letterSpacing: "-0.8px" }}>fursa.</span>
      </div>
      <p style={{ margin: "10px 0 0", fontSize: "15px", color: "#5A665F" }}>A world of ability. A future of opportunity.</p>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "28px", fontSize: "15px", color: "#3F4C45" }}>
      <a href="#about" style={{ textDecoration: "none" }}>About Fursa</a>
      <a href="#organizations" style={{ textDecoration: "none" }}>Partner with us</a>
      <Link to="/about" style={{ textDecoration: "none" }}>Privacy</Link>
      <span style={{ color: "#6E7A73" }}>An initiative by Digital Citizen Fund · © 2026 Fursa</span>
      </div>
      </div>
      </footer>
    </div>
  );
}
