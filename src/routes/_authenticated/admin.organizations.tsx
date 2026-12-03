import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { accountQuery } from "@/lib/account-query";
import { organizationsAdminQuery } from "@/lib/employer-query";
import { reviewOrganization } from "@/lib/employer.functions";
import { OrganizationStatusBadge } from "@/components/employer/organization-status";
import { pageHead } from "@/lib/metadata";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
export const Route = createFileRoute("/_authenticated/admin/organizations")({
  head: () =>
    pageHead(
      "DCF organization approvals",
      "Review registered employer organizations and approve access to paid Fursa projects.",
    ),
  loader: async ({ context }) => {
    const a = await context.queryClient.ensureQueryData(accountQuery);
    if (a.role !== "admin") throw redirect({ to: "/dashboard" });
    await context.queryClient.ensureQueryData(organizationsAdminQuery);
  },
  component: Organizations,
});
function Organizations() {
  const { data } = useSuspenseQuery(organizationsAdminQuery);
  return (
    <main className="page-width py-10 space-y-8">
      <Link to="/dashboard" className="text-sm text-muted-foreground">
        ← Admin dashboard
      </Link>
      <header>
        <p className="eyebrow">Digital Citizen Fund · Admin</p>
        <h1 className="section-title mt-2">Organization approvals</h1>
      </header>
      {!data.length && (
        <p className="text-sm text-muted-foreground">
          No organization profiles have been registered yet.
        </p>
      )}
      {data.map((org) => (
        <OrganizationCard key={org.employer_id} org={org} />
      ))}
    </main>
  );
}
function OrganizationCard({ org }: { org: Record<string, any> }) {
  const review = useServerFn(reviewOrganization);
  const qc = useQueryClient();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function act(status: string) {
    setBusy(true);
    setError("");
    try {
      await review({ data: { employerId: org["employer_id"], status, feedback: note } });
      await qc.invalidateQueries();
      setNote("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not review.");
    } finally {
      setBusy(false);
    }
  }
  const status = org["verification"]?.verification_status;
  return (
    <article className="border border-border bg-card rounded-lg p-6 space-y-4">
      <div className="flex flex-wrap justify-between gap-3">
        <h2 className="font-semibold text-xl">{org["organization_name"]}</h2>
        <OrganizationStatusBadge status={status} />
      </div>
      <dl className="grid sm:grid-cols-2 gap-4 text-sm">
        {[
          ["Type", org["organization_type"]],
          ["Contact", org["contact_person"]],
          ["Business email", org["business_email"]],
          ["Country", org["country"]],
          ["Website", org["website"]],
          ["Work offered", org["work_types"]?.join(", ")],
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="mt-1 break-words">{value || "—"}</dd>
          </div>
        ))}
      </dl>
      <p className="text-sm whitespace-pre-line">{org["description"]}</p>
      {org["verification"]?.feedback && (
        <p className="text-sm text-muted-foreground">
          Previous feedback: {org["verification"].feedback}
        </p>
      )}
      {(status === "pending" || status === "verified") && (
        <>
          <Textarea
            aria-label={`Feedback for ${org["organization_name"]}`}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Feedback to organization"
          />
          <div className="flex flex-wrap gap-3">
            <Button disabled={busy} onClick={() => void act("verified")}>
              Approve Organization
            </Button>
            <Button variant="outline" disabled={busy} onClick={() => void act("needs_more_info")}>
              Request More Information
            </Button>
            <Button variant="outline" disabled={busy} onClick={() => void act("rejected")}>
              Reject
            </Button>
          </div>
        </>
      )}
      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
    </article>
  );
}
