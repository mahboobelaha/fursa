import { formatBtc } from "@/lib/bitcoin-format";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { myWorkQuery } from "@/lib/work-query";
import { ASSIGNMENT_LABEL, PAYMENT_LABEL, workBucket } from "@/lib/opportunity-requirements";
import { pageHead } from "@/lib/metadata";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/worker/work/")({
  head: () => pageHead("My Work", "Your active, submitted and completed projects."),
  loader: ({ context }) => context.queryClient.ensureQueryData(myWorkQuery),
  errorComponent: ({ error }) => <p role="alert" className="py-10">{String(error instanceof Error ? error.message : error)}</p>,
  component: MyWork,
});

const SECTIONS = [["active", "Active", "Projects you are currently completing."], ["review", "Under Review", "Submitted work waiting for approval."], ["completed", "Completed", "Approved projects."]] as const;

function MyWork() {
  const { data } = useSuspenseQuery(myWorkQuery);
  return (
    <div className="py-10 space-y-10 max-w-4xl">
      <header><p className="eyebrow">My Work</p><h1 className="section-title mt-3">Your projects</h1></header>
      {SECTIONS.map(([key, title, empty]) => {
        const items = data.filter((w) => workBucket(w.status) === key);
        return (
          <section key={key}>
            <h2 className="font-semibold text-lg">{title}</h2>
            {items.length === 0 ? <p className="text-sm text-muted-foreground mt-2">{key === "active" ? <>No active projects. <Link to="/worker/opportunities" className="underline">Browse opportunities</Link></> : `Nothing here yet. ${empty}`}</p> : (
              <div className="mt-3 space-y-3">
                {items.map((w) => (
                  <article key={w.id} className="rounded-lg border border-border bg-card p-5 grid gap-3 sm:grid-cols-[1fr_auto] items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-2"><p className="font-medium">{w.title}</p><Badge variant="secondary">{ASSIGNMENT_LABEL[w.status]}</Badge></div>
                      <p className="text-sm text-muted-foreground mt-1">Tasks completed: {w.done}/{w.total} · {formatBtc(w.payment)}{w.submittedAt && ` · Submitted ${new Date(w.submittedAt).toLocaleDateString()}`}</p>
                      {w.paymentStatus && <p className="text-sm mt-1">Payment: <span className="font-semibold">{formatBtc(w.payment)}</span> · Payment status: <span className="font-semibold">{PAYMENT_LABEL[w.paymentStatus]}</span></p>}
                      {w.status === "revision_requested" && w.feedback && <p className="text-sm mt-2 rounded-md bg-secondary p-3"><span className="font-medium">Employer feedback: </span>{w.feedback}</p>}
                    </div>
                    {key === "active" && <Button size="sm" asChild><Link to="/worker/work/$assignment" params={{ assignment: w.id }}>{w.status === "revision_requested" ? "Revise & Resubmit" : "Continue"}</Link></Button>}
                  </article>
                ))}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
