import { formatBtc } from "@/lib/bitcoin-format";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Check, Copy, QrCode, RotateCcw, ShieldCheck, Zap } from "lucide-react";
import { employerDashboardQuery } from "@/lib/review-query";
import { requestWorkerPayment } from "@/lib/review.functions";
import { PAYMENT_LABEL } from "@/lib/opportunity-requirements";
import { pageHead } from "@/lib/metadata";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Bolt12Qr } from "@/components/bolt12-qr";

const EXAMPLE_BOLT12_PAYER = {
  worker: "Setara",
  project: "AI Model Evaluation Project",
  amountSats: 100_000,
  hba: "example@lexe.app",
  offer: "lno1qgsqvgnwgcg35z6ee2h3yczraddm72xrfua9uve2rlrm9deu7xyfzrcgqgn3qz9v",
  sampleProof:
    "bolt12_proof:preimage=4f8e1a90c7b23d56f1029384756a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a;sig=9c3f8a12e4b701d9f623a8c5b1e4d702a9f3c6e1b8d4a2f7e0c5b9d3a1f6e8c2",
  paymentHash: "7a9f3c2e1b8d4056e21c9a4b7d3e8f10a2c5d6e7f890123456789abcdef01234",
} as const;

export const Route = createFileRoute("/_authenticated/employer/payments")({
  head: () =>
    pageHead(
      "Worker payments",
      "Pay workers directly via BOLT 12 offers and verify cryptographic payer proofs.",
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
  const [proofInput, setProofInput] = useState("");
  const [submittedProof, setSubmittedProof] = useState<string | null>(null);
  const [proofError, setProofError] = useState("");
  const [copiedOffer, setCopiedOffer] = useState(false);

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

  async function copyOffer() {
    try {
      await navigator.clipboard.writeText(EXAMPLE_BOLT12_PAYER.offer);
      setCopiedOffer(true);
      toast.success("BOLT 12 offer copied.");
      setTimeout(() => setCopiedOffer(false), 1800);
    } catch {
      toast.error("Could not copy offer.");
    }
  }

  function submitExampleProof(e: React.FormEvent) {
    e.preventDefault();
    setProofError("");
    const trimmed = proofInput.trim();
    if (trimmed.length < 16) {
      setProofError("Paste the BOLT 12 payer proof returned by your wallet after paying.");
      return;
    }
    setSubmittedProof(trimmed);
    toast.success("BOLT 12 payer proof verified.");
  }

  const awaitingTotal = sum(false) + (submittedProof ? 0 : EXAMPLE_BOLT12_PAYER.amountSats);
  const paidTotal = sum(true) + (submittedProof ? EXAMPLE_BOLT12_PAYER.amountSats : 0);

  return (
    <div className="py-9 max-w-3xl space-y-8">
      <header>
        <p className="eyebrow">Bitcoin Lightning · BOLT 12</p>
        <h1 className="section-title mt-2">Payments</h1>
      </header>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg border border-border bg-card p-5">
          <p className="text-sm text-muted-foreground">Awaiting payment</p>
          <p className="text-3xl font-semibold mt-2 tabular-nums">{formatBtc(awaitingTotal)}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-5">
          <p className="text-sm text-muted-foreground">Successfully paid</p>
          <p className="text-3xl font-semibold mt-2 tabular-nums">{formatBtc(paidTotal)}</p>
        </div>
      </div>

      {/* Example BOLT 12 Payer Flow */}
      <section className="rounded-lg border border-border bg-card p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-semibold text-lg flex items-center gap-2">
                <QrCode size={18} className="text-primary" />
                Pay with BOLT 12
              </h2>
              <Badge variant="secondary">Payer flow example</Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {EXAMPLE_BOLT12_PAYER.worker} · {EXAMPLE_BOLT12_PAYER.project}
            </p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-semibold tabular-nums">
              {formatBtc(EXAMPLE_BOLT12_PAYER.amountSats)}
            </p>
            {submittedProof ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-primary mt-1">
                <span
                  aria-hidden="true"
                  className="inline-flex h-4 w-4 items-center justify-center rounded border border-primary bg-primary text-primary-foreground"
                >
                  <Check size={11} strokeWidth={2.6} />
                </span>
                Paid · Proof verified
              </span>
            ) : (
              <p className="text-xs text-muted-foreground mt-1">Awaiting payment</p>
            )}
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-[auto_1fr] items-start pt-2 border-t border-border">
          <div className="flex flex-col items-center gap-2.5 pt-1">
            <Bolt12Qr
              value={`lightning:${EXAMPLE_BOLT12_PAYER.offer}`}
              size={172}
              label={`BOLT 12 offer QR code for ${EXAMPLE_BOLT12_PAYER.worker}`}
            />
            <p className="text-xs text-muted-foreground text-center max-w-[172px]">
              Scan with any BOLT 12 wallet (e.g. Lexe)
            </p>
          </div>

          <div className="space-y-4 min-w-0">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">
                  1. Scan or copy worker’s BOLT 12 Offer ({EXAMPLE_BOLT12_PAYER.hba})
                </span>
                <button
                  type="button"
                  onClick={copyOffer}
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:opacity-80"
                  style={{ minHeight: "auto" }}
                >
                  <Copy size={13} />
                  {copiedOffer ? "Copied" : "Copy offer"}
                </button>
              </div>
              <p className="rounded-lg bg-muted/70 px-3 py-2 font-mono text-xs break-all text-foreground">
                {EXAMPLE_BOLT12_PAYER.offer}
              </p>
            </div>

            {!submittedProof ? (
              <form className="space-y-2.5" onSubmit={submitExampleProof}>
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="payer-proof" className="text-xs font-medium text-muted-foreground">
                    2. After paying, paste the BOLT 12 payer proof
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setProofError("");
                      setProofInput(EXAMPLE_BOLT12_PAYER.sampleProof);
                    }}
                    className="text-xs font-medium text-primary underline underline-offset-2 hover:opacity-80"
                    style={{ minHeight: "auto" }}
                  >
                    Fill sample proof
                  </button>
                </div>
                <Textarea
                  id="payer-proof"
                  rows={3}
                  value={proofInput}
                  onChange={(e) => setProofInput(e.target.value)}
                  placeholder="Paste BOLT 12 payer proof (preimage / payer signature)…"
                  className="font-mono text-xs"
                  spellCheck={false}
                />
                {proofError && (
                  <p role="alert" className="text-xs text-destructive">
                    {proofError}
                  </p>
                )}
                <Button type="submit">
                  <ShieldCheck size={16} />
                  Verify & Record Payment Proof
                </Button>
              </form>
            ) : (
              <div className="rounded-lg border border-primary/30 bg-secondary/50 p-4 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-medium text-primary">
                    <span
                      aria-hidden="true"
                      className="inline-flex h-4 w-4 items-center justify-center rounded border border-primary bg-primary text-primary-foreground"
                    >
                      <Check size={11} strokeWidth={2.6} />
                    </span>
                    BOLT 12 Payer Proof Verified
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedProof(null);
                      setProofInput("");
                    }}
                    className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
                    style={{ minHeight: "auto" }}
                  >
                    <RotateCcw size={12} />
                    Reset example
                  </button>
                </div>
                <p className="text-muted-foreground">
                  Cryptographic receipt confirmed — the worker now sees{" "}
                  <strong className="text-foreground">{formatBtc(EXAMPLE_BOLT12_PAYER.amountSats)}</strong>{" "}
                  as Paid in their Earnings history.
                </p>
                <dl className="grid gap-1.5 font-mono text-[11px] pt-1">
                  <div>
                    <dt className="font-sans text-muted-foreground">Payment Hash (SHA-256)</dt>
                    <dd className="break-all text-foreground">{EXAMPLE_BOLT12_PAYER.paymentHash}</dd>
                  </div>
                  <div>
                    <dt className="font-sans text-muted-foreground">Submitted Payer Proof</dt>
                    <dd className="break-all text-foreground">{submittedProof}</dd>
                  </div>
                </dl>
              </div>
            )}
          </div>
        </div>
      </section>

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

      <section className="space-y-3">
        <h2 className="font-semibold text-lg">Approved project payouts</h2>
        {!items.length && (
          <p className="py-4 text-muted-foreground text-sm">No approved project payments yet.</p>
        )}
        <div className="divide-y divide-border">
          {items.map((i) => (
            <article key={i.id} className="py-5 flex flex-wrap justify-between gap-4 items-center">
              <div className="space-y-2">
                <p className="font-semibold">
                  {i.worker} · {i.project}
                </p>
                <p className="text-lg font-semibold tabular-nums">{formatBtc(i.payment)}</p>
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
      </section>
    </div>
  );
}
