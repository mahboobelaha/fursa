import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { ShieldCheck, LockKeyhole, Save, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { accountQuery } from "@/lib/account-query";
import { organizationAdminQuery } from "@/lib/employer-query";
import { reviewOrganization } from "@/lib/employer.functions";
import { addOrganizationNote } from "@/lib/admin-organizations.functions";
import { organizationReviewSchema, organizationWebsite, type OrganizationDecision } from "@/lib/admin-organization-rules";
import { ORGANIZATION_STATUS, type OrganizationStatus } from "@/lib/employer-rules";
import { pageHead } from "@/lib/metadata";
import { OrganizationStatusBadge } from "@/components/employer/organization-status";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";

export const Route = createFileRoute("/_authenticated/admin/organizations_/$id")({
  head: () => pageHead("DCF organization review", "Private DCF review of organization registration, verification history and employer permissions."),
  loader: async ({ context, params }) => {
    const account = await context.queryClient.ensureQueryData(accountQuery);
    if (account.role !== "admin") throw redirect({ to: "/dashboard" });
    await context.queryClient.ensureQueryData(organizationAdminQuery(params.id));
  },
  component: OrganizationReviewPage,
});
const decisionLabels: Record<OrganizationDecision, string> = {
  verified: "Approve & verify", needs_more_info: "Request more information", rejected: "Reject organization", suspended: "Suspend verification", revoked: "Revoke verification",
};
function statusLabel(status: string) { return ORGANIZATION_STATUS[status as OrganizationStatus] ?? status; }
function OrganizationReviewPage() {
  const { id } = Route.useParams();
  return <OrganizationReview key={id} id={id} />;
}
function OrganizationReview({ id }: { id: string }) {
  const { data } = useSuspenseQuery(organizationAdminQuery(id));
  const { organization: org, verification, projects, history } = data;
  const status = verification?.verification_status ?? "not_submitted";
  const website = organizationWebsite(org.website);
  const review = useServerFn(reviewOrganization);
  const saveNote = useServerFn(addOrganizationNote);
  const cache = useQueryClient();
  const [feedback, setFeedback] = useState("");
  const [internalNote, setInternalNote] = useState("");
  const [decision, setDecision] = useState<OrganizationDecision | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function refresh() {
    await Promise.all([
      cache.invalidateQueries({ queryKey: ["admin", "organizations"] }),
      cache.invalidateQueries({ queryKey: ["employer"] }),
    ]);
  }
  function prepare(next: OrganizationDecision) {
    const parsed = organizationReviewSchema.safeParse({ employerId: id, status: next, expectedStatus: status, feedback, internalNote });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check your review."); return; }
    setError(""); setDecision(next);
  }
  async function confirm() {
    if (!decision) return;
    setBusy(true); setError("");
    try {
      await review({ data: { employerId: id, status: decision, expectedStatus: status, feedback, internalNote } });
      setDecision(null); setFeedback(""); setInternalNote("");
      await refresh(); toast.success("Organization decision saved.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save the decision."); setDecision(null); }
    finally { setBusy(false); }
  }
  async function note() {
    setBusy(true); setError("");
    try {
      await saveNote({ data: { employerId: id, note: internalNote } });
      setInternalNote(""); await refresh(); toast.success("Private review note saved.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save the note."); }
    finally { setBusy(false); }
  }
  return <main className="page-width py-10 space-y-9">
    <Link to="/admin/organizations" className="text-sm text-muted-foreground">← Organizations & employers</Link>
    <header className="space-y-3"><p className="eyebrow">Digital Citizen Fund · Organization review</p><h1 className="section-title break-words">{org.organization_name}</h1><OrganizationStatusBadge status={status} /></header>
    <div className="grid lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-10">
      <div className="space-y-9 min-w-0">
        <section className="space-y-5" aria-labelledby="registration-title">
          <h2 id="registration-title" className="font-semibold text-xl">Registration details</h2>
          <dl className="grid sm:grid-cols-2 gap-5 text-sm">
            {[["Organization type", org.organization_type], ["Country", org.country], ["Contact person", org.contact_person], ["Business email", org.business_email], ["Registered", new Date(org.created_at).toLocaleString("en-GB")], ["Submitted for review", verification?.submitted_at ? new Date(verification.submitted_at).toLocaleString("en-GB") : "Not submitted"], ["Proposed work", org.work_types.join(", ")]].map(([label, value]) => <div key={label}><dt className="text-muted-foreground">{label}</dt><dd className="mt-1 break-words">{value || "Not available"}</dd></div>)}
            <div><dt className="text-muted-foreground">Website</dt><dd className="mt-1 break-all">{website ? <a href={website} rel="noopener noreferrer" target="_blank" className="text-primary underline inline-flex gap-2 items-start">{org.website}<ExternalLink size={14} className="shrink-0 mt-1" /></a> : org.website || "Not available"}</dd></div>
          </dl>
          <p className="text-sm whitespace-pre-line break-words">{org.description}</p>
          {verification?.feedback && <div className="border-l-2 border-primary bg-secondary p-4 text-sm"><h3 className="font-medium mb-1">Current feedback to organization</h3><p className="whitespace-pre-line break-words">{verification.feedback}</p></div>}
        </section>
        <section className="border-t border-border pt-7 space-y-4" aria-labelledby="projects-title">
          <h2 id="projects-title" className="font-semibold text-xl">Existing projects <span className="text-muted-foreground">({projects.length})</span></h2>
          {!projects.length && <p className="text-sm text-muted-foreground">No projects created yet.</p>}
          <ul className="divide-y divide-border">{projects.map((project) => <li key={project.id} className="py-4 space-y-1"><p className="font-medium break-words">{project.title}</p><p className="text-sm text-muted-foreground capitalize">{project.status} · {project.payment_sats.toLocaleString("en-GB")} sats · {project.is_demo ? "Demo" : "Paid project"}</p>{project.submission_deadline && <p className="text-xs text-muted-foreground">Deadline: {new Date(project.submission_deadline).toLocaleString("en-GB")}</p>}</li>)}</ul>
        </section>
        <section className="border-t border-border pt-7 space-y-5" aria-labelledby="history-title">
          <h2 id="history-title" className="font-semibold text-xl">Verification history & private notes</h2>
          {!history.length && <p className="text-sm text-muted-foreground">No review history recorded yet.</p>}
          <ol className="space-y-6">{history.map((entry) => <li key={entry.id} className="border-l-2 border-border pl-4 space-y-2">
            <h3 className="font-medium text-sm">{entry.entryType === "note" ? "Private internal note" : entry.entryType === "baseline" ? "Previously recorded status" : entry.entryType === "submission" ? "Organization submission" : `${entry.previousStatus ? statusLabel(entry.previousStatus) + " → " : ""}${statusLabel(entry.status)}`}</h3>
            <p className="text-xs text-muted-foreground">{new Date(entry.createdAt).toLocaleString("en-GB")} · {entry.actorName || (entry.actorId ? (entry.entryType === "submission" ? "Organization representative" : "DCF administrator") : "Administrator not recorded")}</p>
            {entry.actorId && entry.entryType !== "submission" && <p className="text-xs text-muted-foreground break-all">Administrator: {entry.actorId}</p>}
            {entry.feedback && <p className="text-sm whitespace-pre-line break-words">Feedback to organization: {entry.feedback}</p>}
            {entry.internalNote && <p className="text-sm whitespace-pre-line break-words">{entry.internalNote}</p>}
          </li>)}</ol>
        </section>
      </div>
      <section className="min-w-0 space-y-5 border-t lg:border-t-0 lg:border-l border-border pt-7 lg:pt-0 lg:pl-8" aria-labelledby="decision-title">
        <h2 id="decision-title" className="font-semibold text-xl flex gap-2 items-center"><ShieldCheck size={22} className="text-primary" />DCF review</h2>
        {status === "not_submitted" ? <p className="text-sm text-muted-foreground">This organization has not submitted a verification request.</p> : <div><label htmlFor="organization-feedback" className="text-sm font-medium">Feedback shared with organization</label><Textarea id="organization-feedback" className="mt-2" rows={4} maxLength={2000} value={feedback} onChange={(e) => setFeedback(e.target.value)} disabled={busy} /></div>}
        <div><label htmlFor="private-review-note" className="text-sm font-medium flex gap-2 items-center"><LockKeyhole size={15} />Private internal review note · DCF only</label><Textarea id="private-review-note" className="mt-2" rows={5} maxLength={4000} value={internalNote} onChange={(e) => setInternalNote(e.target.value)} disabled={busy} /><Button className="mt-3" variant="outline" onClick={() => void note()} disabled={busy || !internalNote.trim()}><Save size={16} />Save private note</Button></div>
        {status !== "not_submitted" && <div className="border-t border-border pt-5 flex flex-col gap-3">
          {status !== "verified" && <Button disabled={busy} onClick={() => prepare("verified")}><ShieldCheck />Approve & verify</Button>}
          {status !== "needs_more_info" && <Button variant="outline" disabled={busy} onClick={() => prepare("needs_more_info")}>Request more information</Button>}
          {status !== "rejected" && <Button variant="outline" disabled={busy} onClick={() => prepare("rejected")}>Reject organization</Button>}
          {status === "verified" && <Button variant="outline" disabled={busy} onClick={() => prepare("suspended")}>Suspend verification</Button>}
          {["verified", "suspended"].includes(status) && <Button variant="destructive" disabled={busy} onClick={() => prepare("revoked")}>Revoke verification</Button>}
        </div>}
        {error && <p role="alert" className="text-sm text-destructive break-words">{error}</p>}
      </section>
    </div>
    <Dialog open={decision !== null} onOpenChange={(open) => { if (!open && !busy) setDecision(null); }}>
      <DialogContent><DialogHeader><DialogTitle>{decision ? decisionLabels[decision] : "Confirm decision"}</DialogTitle><DialogDescription>{org.organization_name}</DialogDescription></DialogHeader>
        <p className="text-sm">{decision === "verified" ? "This enables project publishing and eligible worker engagement." : "New projects and assignments will remain blocked until DCF verification is restored. Existing agreed compensation and payment records are preserved."}</p>
        <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setDecision(null)}>Cancel</Button><Button variant={decision === "revoked" || decision === "rejected" ? "destructive" : "default"} disabled={busy} onClick={() => void confirm()}>{busy ? "Saving…" : "Confirm decision"}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  </main>;
}