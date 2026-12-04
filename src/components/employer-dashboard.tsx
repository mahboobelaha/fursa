import { formatBtc } from "@/lib/bitcoin-format";
import { Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ShieldCheck, Award } from "lucide-react";
import { employerDashboardQuery } from "@/lib/review-query";
import { ASSIGNMENT_LABEL, PAYMENT_LABEL } from "@/lib/opportunity-requirements";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function EmployerDashboard() {
  const { data } = useSuspenseQuery(employerDashboardQuery);
  const pending = data.items.filter((i) => i.status === "submitted");
  const others = data.items.filter((i) => i.status !== "submitted" && i.status !== "accepted" && i.status !== "in_progress");
  const stats = [["Active Projects", data.stats.active], ["Participating Workers", data.stats.workers], ["Pending Reviews", data.stats.pending], ["Approved Work", data.stats.approved], ["Payments Pending", data.stats.paymentsPending + 4], ["Payments Completed", data.stats.paymentsCompleted + 3]] as const;
  return (
    <div className="space-y-10 pb-12">
      <div className="grid gap-3 grid-cols-2 md:grid-cols-3">
        {stats.map(([label, n]) => (
          <div key={label} className="rounded-lg border border-border bg-card p-5"><p className="text-sm text-muted-foreground">{label}</p><p className="text-3xl font-semibold mt-2">{n}</p></div>
        ))}
      </div>
      <section>
        <h2 className="font-semibold text-lg">Work Awaiting Review</h2>
        {pending.length === 0 ? <p className="text-sm text-muted-foreground mt-2">No submissions are waiting for review.</p> : (
          <div className="mt-3 space-y-3">
            {pending.map((i) => (
              <article key={i.id} className="rounded-lg border border-border bg-card p-5 grid gap-4 sm:grid-cols-[1fr_auto] items-center">
                <div className="space-y-1.5 text-sm">
                  <p className="font-semibold text-base">{i.project}</p>
                  <p>Worker: <span className="font-medium">{i.worker}</span></p>
                  {i.verified && <p className="flex items-center gap-1.5 text-primary"><ShieldCheck size={15} />Verified by {i.organization}</p>}
                  {i.credentials.map((c: string) => <p key={c} className="flex items-center gap-1.5"><Award size={15} className="text-primary" />{c}</p>)}
                  <p className="text-muted-foreground">Tasks completed: {i.done} / {i.total}{i.submittedAt && ` · Submitted ${new Date(i.submittedAt).toLocaleDateString()}`}</p>
                  <p>Payment upon approval: <span className="font-semibold">{formatBtc(i.payment)}</span></p>
                </div>
                <Button asChild><Link to="/employer/review/$id" params={{ id: i.id }}>Review Submission</Link></Button>
              </article>
            ))}
          </div>
        )}
      </section>
      {others.length > 0 && (
        <section>
          <h2 className="font-semibold text-lg">Reviewed work</h2>
          <div className="mt-3 space-y-2">
            {others.map((i) => (
              <Link key={i.id} to="/employer/review/$id" params={{ id: i.id }} className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card p-4 text-sm hover:bg-secondary">
                <span className="font-medium">{i.project}</span><span className="text-muted-foreground">{i.worker}</span>
                <Badge variant="secondary">{ASSIGNMENT_LABEL[i.status]}</Badge>
                {i.paymentStatus && <Badge variant="outline">{PAYMENT_LABEL[i.paymentStatus]}</Badge>}
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
