import { createFileRoute, redirect } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { accountQuery } from "@/lib/account-query";
import { submissionsAdminQuery } from "@/lib/work-query";
import { ASSIGNMENT_LABEL, PAYMENT_LABEL } from "@/lib/opportunity-requirements";
import { pageHead } from "@/lib/metadata";
import { Badge } from "@/components/ui/badge";
import { formatBtc } from "@/lib/bitcoin-format";

export const Route = createFileRoute("/_authenticated/admin/work")({
  head: () => pageHead("Project submissions", "Admin view of worker project submissions."),
  loader: async ({ context }) => {
    const acc = await context.queryClient.ensureQueryData(accountQuery);
    if (acc.role !== "admin") throw redirect({ to: "/dashboard" });
    return context.queryClient.ensureQueryData(submissionsAdminQuery);
  },
  errorComponent: ({ error }) => <p role="alert" className="page-width py-10">{String(error instanceof Error ? error.message : error)}</p>,
  component: AdminWork,
});

function AdminWork() {
  const { data } = useSuspenseQuery(submissionsAdminQuery);
  return (
    <div className="page-width py-10 space-y-6">
      <header><p className="eyebrow">Admin</p><h1 className="section-title mt-3">Project submissions</h1></header>
      {data.length === 0 && <p className="text-muted-foreground">No assignments yet.</p>}
      {data.map((a) => (
        <details key={a.id} className="rounded-lg border border-border bg-card p-5">
          <summary className="cursor-pointer flex flex-wrap items-center gap-3">
            <span className="font-medium">{a.worker}</span><span className="text-sm text-muted-foreground">{a.project}</span>
            <Badge variant="secondary">{ASSIGNMENT_LABEL[a.status]}</Badge>
            {a.paymentStatus && <Badge variant="outline">Payment: {PAYMENT_LABEL[a.paymentStatus]}</Badge>}
            {a.rating && <span className="text-sm">Employer rating: {a.rating.replace("_", " ")}</span>}
            <span className="text-sm text-muted-foreground">{a.responses.length} responses · {formatBtc(a.payment)}</span>
          </summary>
          {a.note && <p className="mt-3 text-sm">Employer note: {a.note}</p>}
          <ol className="mt-4 space-y-3 text-sm">
            {a.responses.map((r) => (
              <li key={r.position} className="border-t border-border pt-3">
                <p className="font-medium">{r.position}. {r.title}: preference: {r.preference}</p>
                <p className="text-muted-foreground">{r.dimensions.join(", ")}</p>
                <p className="mt-1">{r.reason}</p>
              </li>
            ))}
          </ol>
        </details>
      ))}
    </div>
  );
}
