import { useEffect, type CSSProperties } from "react";
import { AwardSeal } from "@/components/award-seal";
import { Button } from "@/components/ui/button";

const COLORS = ["var(--fz-lightning)", "var(--fz-forest)", "var(--ds-sky)"];
const PIECES = Array.from({ length: 18 }, (_, i) => {
  const angle = (Math.PI * 2 * i) / 18;
  const reach = 150 + (i % 3) * 40;
  return {
    x: Math.round(Math.cos(angle) * reach),
    y: Math.round(Math.sin(angle) * reach),
    color: COLORS[i % 3],
    delay: 300 + (i % 6) * 40,
  };
});

/** The moment a badge is earned: the seal pops in over the page until the learner moves on. */
export function BadgeCelebration({
  title,
  onContinue,
  onView,
}: {
  title: string;
  onContinue: () => void;
  onView: () => void;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onContinue();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onContinue]);
  return (
    <div className="bc-overlay" role="dialog" aria-modal="true" aria-labelledby="bc-title">
      <div className="bc-card">
        <div className="bc-stage" aria-hidden="true">
          <span className="bc-rays" />
          {PIECES.map((piece, i) => (
            <i
              key={i}
              className="bc-piece"
              style={
                {
                  "--x": `${piece.x}px`,
                  "--y": `${piece.y}px`,
                  background: piece.color,
                  animationDelay: `${piece.delay}ms`,
                } as CSSProperties
              }
            />
          ))}
          <AwardSeal className="bc-seal" />
        </div>
        <p className="eyebrow bc-rise">Badge earned</p>
        <h2 id="bc-title" className="bc-title bc-rise">
          {title}
        </h2>
        <p className="bc-copy bc-rise">You finished every lesson in this module.</p>
        <div className="bc-actions bc-rise">
          <Button variant="outline" onClick={onView}>
            View badge
          </Button>
          <Button autoFocus onClick={onContinue}>
            Continue
          </Button>
        </div>
      </div>
    </div>
  );
}
