import type { ReactNode } from "react";

/** Frames one training step: reading sits on the page, anything answered sits in the gold quiz panel. */
export function TrainingStep({ kind, children }: { kind: "read" | "quiz"; children: ReactNode }) {
  return <section className={kind === "quiz" ? "ts-quiz" : undefined}>{children}</section>;
}

/** Back and forward controls, pinned to the bottom of the window so they never move between steps. */
export function TrainingNav({ back, next }: { back: ReactNode; next: ReactNode }) {
  return (
    <nav className="ts-nav" aria-label="Step navigation">
      <div className="ts-nav-inner">
        <div className="ts-nav-row">
          {back}
          {next}
        </div>
      </div>
    </nav>
  );
}
