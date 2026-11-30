import { useState, type CSSProperties, type ReactNode } from "react";

/* Homepage "How it works" showcase: each step reveals a focused slice of the real Fursa screens. */

const STEPS = [
  { title: "Learn", copy: "Build essential AI skills and learn to use AI tools confidently in your everyday work." },
  { title: "Prove your skills", copy: "Take practical assessments and earn credentials verified by a trusted partner, without exposing your identity." },
  { title: "Work", copy: "Connect with opportunities that value your skills and expertise." },
  { title: "Earn", copy: "Get paid in Bitcoin to a wallet you control, with no bank account needed." },
] as const;

const card: CSSProperties = { background: "#FFFFFF", borderRadius: "18px", boxShadow: "0 18px 40px rgba(16,26,21,0.12)", padding: "22px" };
const label: CSSProperties = { fontSize: "11px", letterSpacing: "1.6px", textTransform: "uppercase", color: "#1D5C44", fontWeight: 600 };
const muted: CSSProperties = { fontSize: "13px", color: "#5A665F" };

function Pill({ children, tone = "sage" }: { children: ReactNode; tone?: "sage" | "gold" | "green" }) {
  const tones = { sage: ["#E6EEE8", "#1D5C44"], gold: ["#FBEFD2", "#8A5A12"], green: ["#1D5C44", "#FFFFFF"] } as const;
  const [bg, fg] = tones[tone];
  return <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "5px 10px", borderRadius: "999px", background: bg, color: fg, fontSize: "12px", fontWeight: 500 }}>{children}</span>;
}

function Check({ color = "#1D5C44" }: { color?: string }) {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.6" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;
}

function LearnMock() {
  return (
    <div style={card}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
        <span style={label}>Module 2 · The rubric</span>
        <span style={muted}>Lesson 3 of 4</span>
      </div>
      <div style={{ height: "6px", borderRadius: "6px", background: "#ECEFEA", marginTop: "12px" }}><div style={{ width: "62%", height: "100%", borderRadius: "6px", background: "#1D5C44" }} /></div>
      <p style={{ margin: "18px 0 8px", ...muted }}>User prompt</p>
      <div style={{ padding: "12px 14px", borderRadius: "12px", background: "#F6F5F1", fontSize: "14px" }}>“Explain how solar panels work in three bullet points.”</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginTop: "12px" }}>
        <div style={{ padding: "12px", borderRadius: "12px", border: "2px solid #1D5C44", fontSize: "13px", lineHeight: 1.45 }}>
          <strong style={{ display: "block", marginBottom: "6px" }}>Response A</strong>• Cells absorb sunlight<br />• Electrons start moving<br />• An inverter powers homes
        </div>
        <div style={{ padding: "12px", borderRadius: "12px", border: "1px solid #DCDED8", fontSize: "13px", lineHeight: 1.45, color: "#5A665F" }}>
          <strong style={{ display: "block", marginBottom: "6px", color: "#101A15" }}>Response B</strong>Solar panels are a renewable technology with a long history that began in…
        </div>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "14px" }}>
        <Pill tone="green"><Check color="#FFFFFF" /> Instruction following</Pill>
        <Pill tone="green"><Check color="#FFFFFF" /> Accuracy</Pill>
        <Pill>Reasoning</Pill>
      </div>
      <div style={{ marginTop: "14px", padding: "12px 14px", borderRadius: "12px", background: "#E6EEE8", fontSize: "13px", color: "#1D5C44" }}>
        <strong>Great call.</strong> A follows the three-bullet instruction; B ignores the format.
      </div>
    </div>
  );
}

function ProveMock() {
  return (
    <div style={card}>
      <span style={label}>Skill Passport</span>
      <div style={{ marginTop: "14px", padding: "18px", borderRadius: "16px", background: "linear-gradient(135deg, #1D5C44, #2C7A5C)", color: "#FFFFFF" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px" }}>
          <div>
            <p style={{ margin: 0, fontSize: "12px", opacity: 0.8 }}>Fursa Certified</p>
            <p style={{ margin: "4px 0 0", fontSize: "20px", fontWeight: 500, letterSpacing: "-0.01em" }}>AI Evaluation Specialist</p>
          </div>
          <div style={{ flex: "0 0 auto", width: "62px", height: "62px", borderRadius: "50%", border: "3px solid #F4DBA2", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "18px", fontWeight: 600 }}>92%</div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "16px", marginTop: "18px", fontSize: "12px", opacity: 0.9 }}>
          <span>Issued by Fursa</span><span>Credential ID FC-AIE-2026</span>
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "12px", marginTop: "14px", padding: "12px 14px", borderRadius: "12px", background: "#F6F5F1" }}>
        <span style={{ width: "32px", height: "32px", borderRadius: "10px", background: "#E6EEE8", display: "flex", alignItems: "center", justifyContent: "center", flex: "0 0 auto" }}><Check /></span>
        <div style={{ minWidth: 0 }}>
          <p style={{ margin: 0, fontSize: "14px", fontWeight: 500 }}>Verified ✓ by Digital Citizen Fund</p>
          <p style={{ margin: "2px 0 0", ...muted }}>No ID documents shared with employers</p>
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "8px", marginTop: "12px" }}>
        {[["Accuracy", 95], ["Reasoning", 90], ["Instructions", 94], ["Context & Safety", 88]].map(([n, v]) => (
          <div key={n} style={{ fontSize: "12px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", color: "#5A665F" }}><span>{n}</span><span>{v}%</span></div>
            <div style={{ height: "5px", borderRadius: "5px", background: "#ECEFEA", marginTop: "5px" }}><div style={{ width: `${v}%`, height: "100%", borderRadius: "5px", background: "#1D5C44" }} /></div>
          </div>
        ))}
      </div>
    </div>
  );
}

function WorkMock() {
  return (
    <div style={card}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
        <span style={label}>Active project</span>
        <Pill tone="gold">50,000 sats</Pill>
      </div>
      <p style={{ margin: "10px 0 0", fontSize: "19px", fontWeight: 500, letterSpacing: "-0.01em" }}>AI Model Evaluation Project</p>
      <div style={{ display: "flex", gap: "6px", marginTop: "14px" }} aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} style={{ flex: 1, height: "6px", borderRadius: "6px", background: i < 2 ? "#1D5C44" : i === 2 ? "#8FBFA6" : "#ECEFEA" }} />
        ))}
      </div>
      <p style={{ margin: "8px 0 0", ...muted }}>Task 3 of 5 · Travel time reasoning</p>
      <div style={{ marginTop: "14px", padding: "12px 14px", borderRadius: "12px", background: "#F6F5F1", fontSize: "14px" }}>“The bus leaves at 8:40 and the trip takes 95 minutes. When does it arrive?”</div>
      <p style={{ margin: "14px 0 8px", ...muted }}>Which response is better?</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "6px", fontSize: "12px", textAlign: "center" }}>
        {["A is better", "B is better", "Similar", "Both flawed"].map((o, i) => (
          <span key={o} style={{ padding: "9px 4px", borderRadius: "10px", border: i === 0 ? "2px solid #1D5C44" : "1px solid #DCDED8", background: i === 0 ? "#E6EEE8" : "#FFFFFF", fontWeight: i === 0 ? 600 : 400 }}>{o}</span>
        ))}
      </div>
      <div style={{ marginTop: "12px", padding: "10px 12px", borderRadius: "10px", border: "1px solid #DCDED8", fontSize: "13px", color: "#5A665F" }}>A correctly adds 1h 35m and gives 10:15…</div>
    </div>
  );
}

function EarnMock() {
  return (
    <div style={card}>
      <span style={label}>Earnings</span>
      <p style={{ margin: "10px 0 0", ...muted }}>Total earned</p>
      <p style={{ margin: "2px 0 0", fontSize: "34px", fontWeight: 500, letterSpacing: "-0.02em" }}>50,000 <span style={{ fontSize: "16px", color: "#5A665F" }}>sats</span></p>
      <div style={{ marginTop: "14px", padding: "14px", borderRadius: "14px", border: "1px solid #ECEFEA", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
        <div style={{ minWidth: 0 }}>
          <p style={{ margin: 0, fontSize: "14px", fontWeight: 500 }}>AI Model Evaluation Project</p>
          <p style={{ margin: "2px 0 0", ...muted }}>Approved · Excellent quality</p>
        </div>
        <Pill>Payment ready</Pill>
      </div>
      <div style={{ marginTop: "12px", padding: "14px", borderRadius: "14px", background: "#FBEFD2", display: "flex", alignItems: "center", gap: "12px" }}>
        <span style={{ width: "34px", height: "34px", borderRadius: "10px", background: "#D9A441", display: "flex", alignItems: "center", justifyContent: "center", flex: "0 0 auto" }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="#FFFFFF" aria-hidden="true"><path d="M13 2L4 14h7l-1 8 9-12h-7z" /></svg>
        </span>
        <div style={{ minWidth: 0 }}>
          <p style={{ margin: 0, fontSize: "14px", fontWeight: 500, color: "#5C3D0B" }}>Lightning address ✓</p>
          <p style={{ margin: "2px 0 0", fontSize: "13px", color: "#8A5A12", overflowWrap: "anywhere" }}>maryam@wallet.example</p>
        </div>
      </div>
      <p style={{ margin: "14px 0 0", display: "flex", alignItems: "center", gap: "8px", ...muted }}><Check /> Paid in Bitcoin. No bank account needed.</p>
    </div>
  );
}

const MOCKS = [LearnMock, ProveMock, WorkMock, EarnMock];

export function JourneyShowcase() {
  const [active, setActive] = useState(0);
  return (
    <div style={{ marginTop: "64px", display: "flex", flexWrap: "wrap", gap: "64px", alignItems: "center" }}>
      <div role="tablist" aria-label="How Fursa works" aria-orientation="vertical" style={{ flex: "1 1 min(420px, 100%)", display: "flex", flexDirection: "column", borderLeft: "1px solid #DCDED8" }}>
        {STEPS.map((s, i) => {
          const on = i === active;
          return (
            <button
              key={s.title}
              type="button"
              role="tab"
              id={`fz-step-${i}`}
              aria-selected={on}
              aria-controls="fz-step-panel"
              onClick={() => setActive(i)}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              style={{ textAlign: "left", background: "none", border: 0, cursor: "pointer", font: "inherit", padding: "20px 0 20px 32px", borderLeft: `2px solid ${on ? "#1D5C44" : "transparent"}`, marginLeft: "-1px", transition: "border-color .3s" }}
            >
              <span style={{ display: "block", fontWeight: on ? 500 : 400, fontSize: "30px", letterSpacing: "-0.02em", color: on ? "#101A15" : "#9AA39E", transition: "color .3s" }}>{i + 1}.&#160;&#160;{s.title}</span>
              <span style={{ display: "block", margin: "10px 0 0", fontSize: "16px", lineHeight: 1.55, color: on ? "#5A665F" : "#A3ABA6", maxWidth: "440px", transition: "color .3s" }}>{s.copy}</span>
            </button>
          );
        })}
      </div>
      <div
        id="fz-step-panel"
        role="tabpanel"
        aria-labelledby={`fz-step-${active}`}
        style={{ flex: "1 1 min(480px, 100%)", padding: "8px", borderRadius: "30px", background: "linear-gradient(135deg, #CFE3D6, #F2DDB2, #BFD9E6)" }}
      >
        <div style={{ borderRadius: "23px", background: "linear-gradient(160deg, #22433A, #16302A)", padding: "clamp(18px, 4vw, 40px)", display: "grid" }}>
          {MOCKS.map((Mock, i) => (
            <div key={i} aria-hidden={i !== active} className="fz-mock" style={{ gridArea: "1 / 1", opacity: i === active ? 1 : 0, transform: i === active ? "none" : "translateY(10px)", visibility: i === active ? "visible" : "hidden", transition: "opacity .45s ease, transform .45s ease, visibility .45s" }}>
              <Mock />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
