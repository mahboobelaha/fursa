import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { ShieldCheck, Award, LockKeyhole, Zap } from "lucide-react";
import { accountQuery } from "@/lib/account-query";
import { submissionReviewQuery } from "@/lib/review-query";
import { reviewSubmission, requestWorkerPayment } from "@/lib/review.functions";
import {
  ASSIGNMENT_LABEL,
  PAYMENT_LABEL,
  QUALITY_LABEL,
  QUALITY_RATINGS,
  type QualityRating,
} from "@/lib/opportunity-requirements";
import { pageHead } from "@/lib/metadata";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
import { formatBtc } from "@/lib/bitcoin-format";
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/_authenticated/employer/review/$id")({
  head: () => pageHead("Review submission", "Review a worker's production evaluation work."),
  loader: async ({ context, params }) => {
    const acc = await context.queryClient.ensureQueryData(accountQuery);
    if (acc.role !== "employer") throw redirect({ to: "/dashboard" });
    return context.queryClient.ensureQueryData(submissionReviewQuery(params.id));
  },
  errorComponent: ({ error }) => (
    <p role="alert" className="page-width py-10">
      {String(error instanceof Error ? error.message : error)}
    </p>
  ),
  component: Review,
});

const PREF: Record<string, string> = {
  a: "Response A is better",
  b: "Response B is better",
  similar: "Both are similar",
  both_flawed: "Both are flawed",
};

function Review() {
  const { id } = Route.useParams();
  return <ReviewBody key={id} />;
}

function ReviewBody() {
  const { id } = Route.useParams();
  const { data: s } = useSuspenseQuery(submissionReviewQuery(id));
  const qc = useQueryClient();
  const review = useServerFn(reviewSubmission);
  const pay = useServerFn(requestWorkerPayment);
  const [rating, setRating] = useState<QualityRating | "">("");
  const [note, setNote] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const w = s.worker;

  async function decide(decision: "approve" | "revision") {
    setErr("");
    if (!rating) {
      setErr("Choose an overall quality rating.");
      return;
    }
    setBusy(true);
    try {
      await review({ data: { id, decision, rating, note } });
      toast.success(
        decision === "approve" ? "Work approved. Payment is ready." : "Revision requested.",
      );
      setConfirm(false);
      await qc.invalidateQueries();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not save review.");
      setConfirm(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="py-10 space-y-10">
      <div>
        <Link to="/employer/submissions" className="text-sm text-muted-foreground underline">
          ← Back to submissions
        </Link>
        <p className="eyebrow mt-6">Project</p>
        <div className="flex flex-wrap items-center gap-3 mt-2">
          <h1 className="section-title">{s.project}</h1>
          <Badge variant="secondary">{ASSIGNMENT_LABEL[s.status]}</Badge>
        </div>
      </div>

      <section className="rounded-lg border border-border bg-card p-6 grid gap-6 md:grid-cols-2">
        <div className="space-y-2">
          <p className="eyebrow">Worker</p>
          <p className="text-2xl font-semibold">{w.name}</p>
          {w.verified && (
            <p className="flex items-center gap-1.5 text-sm text-primary">
              <ShieldCheck size={16} />
              Verified by {w.organization}
            </p>
          )}
          {w.credentials.map((c: { title: string; score: number }) => (
            <div key={c.title} className="text-sm">
              <p className="flex items-center gap-1.5 font-medium">
                <Award size={16} className="text-primary" />
                {c.title}
              </p>
              <p className="text-muted-foreground ml-6">Qualification Score: {c.score}%</p>
            </div>
          ))}
        </div>
        <dl className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="text-muted-foreground">Availability</dt>
            <dd className="mt-1">{w.availability || "Not available"}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Languages</dt>
            <dd className="mt-1">{w.languages.join(", ") || "Not available"}</dd>
          </div>
          <div className="col-span-2">
            <dt className="text-muted-foreground">Relevant Skills</dt>
            <dd className="mt-2 flex flex-wrap gap-1.5">
              {w.skills.map((k: string) => (
                <Badge key={k} variant="outline">
                  {k}
                </Badge>
              ))}
            </dd>
          </div>
        </dl>
        <p className="md:col-span-2 flex items-center gap-2 text-xs text-muted-foreground border-t border-border pt-4">
          <LockKeyhole size={14} />
          Private identity. Verified ability. Personal details stay private.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="font-semibold text-lg">Submission</h2>
        {s.tasks.map((t) => (
          <article key={t.id} className="rounded-lg border border-border bg-card p-5 space-y-4">
            <p className="font-medium">
              Task {t.position}: {t.title}
            </p>
            <div className="text-sm">
              <p className="text-muted-foreground">User prompt</p>
              <p className="mt-1">{t.prompt}</p>
            </div>
            <div className="grid gap-3 md:grid-cols-2 text-sm">
              <div className="rounded-md bg-secondary p-4">
                <p className="font-medium mb-1">Response A</p>
                <p>{t.a}</p>
              </div>
              <div className="rounded-md bg-secondary p-4">
                <p className="font-medium mb-1">Response B</p>
                <p>{t.b}</p>
              </div>
            </div>
            {t.response ? (
              <div className="border-t border-border pt-4 text-sm space-y-2">
                <p>
                  <span className="text-muted-foreground">Judgment: </span>
                  <span className="font-medium">
                    {PREF[t.response.choice] ?? t.response.choice}
                  </span>
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {t.response.dimensions.map((d) => (
                    <Badge key={d} variant="outline">
                      {d.replace(/_/g, " ")}
                    </Badge>
                  ))}
                </div>
                <p className="text-muted-foreground">Rationale</p>
                <p>{t.response.reason}</p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Not answered.</p>
            )}
          </article>
        ))}
      </section>

      {s.status === "submitted" ? (
        <section className="rounded-lg border border-border bg-card p-6 space-y-5 max-w-2xl">
          <h2 className="font-semibold text-lg">Overall Quality</h2>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Overall quality">
            {QUALITY_RATINGS.map((r) => (
              <Button
                key={r}
                type="button"
                role="radio"
                aria-checked={rating === r}
                variant={rating === r ? "default" : "outline"}
                onClick={() => setRating(r)}
              >
                {QUALITY_LABEL[r]}
              </Button>
            ))}
          </div>
          <div>
            <label htmlFor="note" className="text-sm font-medium">
              Note to worker{" "}
              <span className="text-muted-foreground font-normal">
                (required when requesting a revision)
              </span>
            </label>
            <Textarea
              id="note"
              className="mt-2"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={4}
            />
          </div>
          {err && (
            <p className="text-sm text-destructive" role="alert">
              {err}
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            <Button
              onClick={() => {
                setErr("");
                if (!rating) setErr("Choose an overall quality rating.");
                else setConfirm(true);
              }}
              disabled={busy}
            >
              Approve Work
            </Button>
            <Button variant="outline" onClick={() => decide("revision")} disabled={busy}>
              Request Revision
            </Button>
          </div>
          <AlertDialog open={confirm} onOpenChange={setConfirm}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Approve {w.name}'s submission?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will mark the work as complete and make the agreed payment of{" "}
                  {formatBtc(s.payment)} ready for payment.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  disabled={busy}
                  onClick={(e) => {
                    e.preventDefault();
                    decide("approve");
                  }}
                >
                  {busy ? "Approving…" : "Approve Work"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </section>
      ) : (
        <section className="rounded-lg border border-border bg-card p-6 space-y-3 max-w-2xl text-sm">
          {s.rating && (
            <p>
              Overall quality: <span className="font-medium">{QUALITY_LABEL[s.rating]}</span>
            </p>
          )}
          {s.status === "revision_requested" && <p>Revision requested: {s.revisionFeedback}</p>}
          {s.note && <p>Note: {s.note}</p>}
        </section>
      )}

      {s.payment_record && (
        <section className="rounded-lg border border-primary/40 bg-card p-6 max-w-2xl space-y-3">
          <h2 className="font-semibold text-lg">
            {s.payment_record.status === "ready"
              ? "Approved – Awaiting Payment"
              : `Payment ${PAYMENT_LABEL[s.payment_record.status]}`}
          </h2>
          <dl className="grid grid-cols-2 gap-2 text-sm">
            <dt className="text-muted-foreground">Worker</dt>
            <dd>{w.name}</dd>
            <dt className="text-muted-foreground">Project</dt>
            <dd>{s.project}</dd>
            <dt className="text-muted-foreground">Amount</dt>
            <dd className="font-semibold">{formatBtc(s.payment_record.amount)}</dd>
            <dt className="text-muted-foreground">Destination</dt>
            <dd>
              {s.hasPayoutAddress
                ? "Worker Lightning Address"
                : "Worker has not added a Lightning address yet"}
            </dd>
          </dl>
          {(s.payment_record.status === "ready" || s.payment_record.status === "failed") && (
            <Button
              disabled={busy || !s.hasPayoutAddress}
              onClick={async () => {
                setBusy(true);
                try {
                  const r = await pay({ data: { assignmentId: id } });
                  toast.info(r.message);
                } catch (e) {
                  toast.error(e instanceof Error ? e.message : "Could not request payment.");
                } finally {
                  setBusy(false);
                }
              }}
            >
              <Zap />
              Pay {formatBtc(s.payment_record.amount)}
            </Button>
          )}
        </section>
      )}
    </div>
  );
}
