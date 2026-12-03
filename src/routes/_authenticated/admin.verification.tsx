import { createFileRoute, redirect } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { pageHead } from "@/lib/metadata";
import { accountQuery } from "@/lib/account-query";
import { verificationQueueQuery, STATUS_TEXT } from "@/lib/verification-query";
import { listVerificationQueue, reviewVerification, type VerificationStatus } from "@/lib/verification.functions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/admin/verification")({
  head: () => pageHead("Verification queue", "Review and verify Fursa workers on behalf of Digital Citizen Fund."),
  loader: async ({ context }) => {
    const account = await context.queryClient.ensureQueryData(accountQuery);
    if (account.role !== "admin") throw redirect({ to: "/dashboard" });
    await context.queryClient.ensureQueryData(verificationQueueQuery);
  },
  component: AdminVerification,
});

type Item = Awaited<ReturnType<typeof listVerificationQueue>>[number];

function AdminVerification() {
  const { data } = useSuspenseQuery(verificationQueueQuery);
  const pending = data.filter((d) => d.verification_status === "pending");
  const others = data.filter((d) => d.verification_status !== "pending");
  return (
    <main className="page-width py-12 space-y-10">
      <header>
        <p className="eyebrow">Admin · Digital Citizen Fund</p>
        <h1 className="section-title mt-3">Verification</h1>
        <p className="section-copy mt-3">Workers waiting for review. Internal notes are never shown to workers or employers.</p>
      </header>
      <section className="space-y-4">
        <h2 className="font-semibold">Waiting for review ({pending.length})</h2>
        {pending.length === 0 && <p className="text-sm text-muted-foreground">No workers are waiting right now.</p>}
        {pending.map((i) => <WorkerCard key={i.worker_id} item={i} />)}
      </section>
      {others.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-semibold">Reviewed</h2>
          {others.map((i) => <WorkerCard key={i.worker_id} item={i} />)}
        </section>
      )}
    </main>
  );
}

function WorkerCard({ item }: { item: Item }) {
  const p = item.profile;
  const review = useServerFn(reviewVerification);
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const status = item.verification_status as VerificationStatus;

  async function act(s: "verified" | "needs_more_info" | "rejected") {
    setBusy(true);
    setError("");
    try {
      await review({ data: { workerId: item.worker_id, status: s, note } });
      setNote("");
      await qc.invalidateQueries({ queryKey: ["verification-queue"] });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="rounded-lg border border-border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-semibold">{p ? `${p.first_name} ${p.last_name}` : "Unknown worker"}</p>
          <dl className="mt-2 grid gap-1 text-sm">
            <Row k="Country" v={p?.country} />
            <Row k="Education" v={p ? `${p.education_level} · ${p.field_of_study}` : ""} />
            <Row k="Profile completed" v={p?.onboarding_completed ? "Yes" : "No"} />
            <Row k="Submitted" v={item.submitted_at ? new Date(item.submitted_at).toLocaleString() : ""} />
            {item.verified_at && <Row k="Verified" v={new Date(item.verified_at).toLocaleString()} />}
          </dl>
        </div>
        <Badge variant={status === "verified" ? "default" : "secondary"}>{STATUS_TEXT[status]}</Badge>
      </div>

      <Button variant="link" className="px-0 mt-2" onClick={() => setOpen((o) => !o)}>
        {open ? "Hide private profile" : "Open private profile"}
      </Button>
      {open && p && (
        <dl className="mt-2 grid gap-1 text-sm border-t border-border pt-3">
          <Row k="City / region" v={p.city_region} />
          <Row k="Languages" v={[p.preferred_language, ...p.other_languages].join(", ")} />
          <Row k="School" v={p.school} />
          <Row k="Graduation" v={p.graduation_status} />
          <Row k="Experience" v={p.experience_areas.join(", ")} />
          <Row k="Skills" v={p.skills.join(", ")} />
          <Row k="Interests" v={p.work_interests.join(", ")} />
          <Row k="Availability" v={p.weekly_hours} />
        </dl>
      )}
      {item.internal_notes && <p className="text-xs text-muted-foreground mt-3">Internal note: {item.internal_notes}</p>}

      <Textarea className="mt-4" placeholder="Optional internal note (admins only)" value={note} onChange={(e) => setNote(e.target.value)} />
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" disabled={busy} onClick={() => act("verified")}>Verify Worker</Button>
        <Button size="sm" variant="outline" disabled={busy} onClick={() => act("needs_more_info")}>Request More Information</Button>
        <Button size="sm" variant="outline" disabled={busy} onClick={() => act("rejected")}>Reject Verification</Button>
      </div>
      {error && <p className="text-destructive text-sm mt-2" role="alert">{error}</p>}
    </article>
  );
}

function Row({ k, v }: { k: string; v: string | null | undefined }) {
  return (
    <div className="grid grid-cols-[9rem_1fr] gap-3">
      <dt className="text-muted-foreground">{k}</dt>
      <dd>{v || "Not available"}</dd>
    </div>
  );
}
