import { formatBtc } from "@/lib/bitcoin-format";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Zap } from "lucide-react";
import { employerDashboardQuery } from "@/lib/review-query";
import { requestWorkerPayment } from "@/lib/review.functions";
import { PAYMENT_LABEL } from "@/lib/opportunity-requirements";
import { pageHead } from "@/lib/metadata";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
export const Route = createFileRoute("/_authenticated/employer/payments")({
  head: () =>
    pageHead(
      "Worker payments",
      "Track approved compensation, pending Lightning payouts, payment confirmations and failures.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(employerDashboardQuery),
  component: Payments,
});
function Payments() {
  const { data } = useSuspenseQuery(employerDashboardQuery);
  const pay = useServerFn(requestWorkerPayment);
  const qc = useQueryClient();
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const items = data.items.filter((i) => i.paymentStatus);
  const sum = (paid: boolean) =>
    items
      .filter((i) => (paid ? i.paymentStatus === "paid" : i.paymentStatus !== "paid"))
      .reduce((s, i) => s + i.payment, 0);
  async function send(id: string) {
    setBusy(id);
    setMessage("");
    setError("");
    try {
      const r = await pay({ data: { assignmentId: id } });
      setMessage(r.message);
      await qc.invalidateQueries({ queryKey: employerDashboardQuery.queryKey });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not request payment.");
    } finally {
      setBusy(null);
    }
  }
  return (
    <div className="py-9 space-y-7">
      <header>
        <p className="eyebrow">Bitcoin Lightning</p>
        <h1 className="section-title mt-2">Payments</h1>
      </header>
      <div className="grid grid-cols-2 gap-4 border-y border-border py-5">
        <div>
          <p className="text-sm text-muted-foreground">Awaiting payment</p>
          <p className="text-2xl font-semibold mt-2">{formatBtc(sum(false))}</p>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Successfully paid</p>
          <p className="text-2xl font-semibold mt-2">{formatBtc(sum(true))}</p>
        </div>
      </div>
      {message && (
        <p role="status" className="bg-secondary border-l-2 border-primary p-4 text-sm">
          {message}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {!items.length && (
        <p className="py-8 text-muted-foreground text-sm">No approved payments yet.</p>
      )}
      <div className="divide-y divide-border">
        {items.map((i) => (
          <article key={i.id} className="py-5 flex flex-wrap justify-between gap-4 items-center">
            <div className="space-y-2">
              <p className="font-semibold">
                {i.worker} · {i.project}
              </p>
              <p className="text-lg font-semibold">{formatBtc(i.payment)}</p>
              <Badge variant={i.paymentStatus === "paid" ? "default" : "secondary"}>
                {i.paymentStatus === "ready"
                  ? "Approved – Awaiting Payment"
                  : PAYMENT_LABEL[i.paymentStatus ?? "not_ready"]}
              </Badge>
            </div>
            {(i.paymentStatus === "ready" || i.paymentStatus === "failed") && (
              <Button disabled={busy !== null} onClick={() => void send(i.id)}>
                <Zap />
                {busy === i.id
                  ? "Checking…"
                  : i.paymentStatus === "failed"
                    ? "Retry payment"
                    : "Pay Worker"}
              </Button>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
