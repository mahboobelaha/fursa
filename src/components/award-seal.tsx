const CX = 60;
const CY = 58;

/** Points of a star or serrated disc: `count` tips at `outer`, with notches at `inner` between them. */
function burst(count: number, outer: number, inner: number) {
  return Array.from({ length: count * 2 }, (_, i) => {
    const radius = i % 2 ? inner : outer;
    const angle = (Math.PI * i) / count;
    return `${(CX + radius * Math.sin(angle)).toFixed(1)},${(CY - radius * Math.cos(angle)).toFixed(1)}`;
  }).join(" ");
}

const EDGE = burst(22, 53, 47);
const STAR = burst(5, 20, 8.5);

/** A gold rosette with ribbon tails, shown on awards the worker has earned. */
export function AwardSeal({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 150" className={className} role="img" aria-label="Award earned">
      <path d="M41 96 27 146l17-9 12 12 8-50Z" fill="var(--ds-green-track)" />
      <path d="M79 96l14 50-17-9-12 12-8-50Z" fill="var(--fz-forest)" />
      <polygon points={EDGE} fill="var(--fz-lightning)" />
      <circle cx={CX} cy={CY} r="42" fill="var(--fz-gold)" />
      <circle
        cx={CX}
        cy={CY}
        r="36"
        fill="none"
        stroke="var(--fz-lightning)"
        strokeWidth="1.5"
        strokeDasharray="1.5 4"
        strokeLinecap="round"
      />
      <circle cx={CX} cy={CY} r="29" fill="none" stroke="var(--fz-lightning)" strokeWidth="1" />
      <polygon points={STAR} fill="var(--fz-forest)" />
    </svg>
  );
}
