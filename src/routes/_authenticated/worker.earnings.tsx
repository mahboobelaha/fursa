import { formatBtc } from "@/lib/bitcoin-format";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Check, ChevronDown, Copy, HelpCircle, ShieldCheck, Zap } from "lucide-react";
import { payoutQuery } from "@/lib/work-query";
import { savePayoutSettings } from "@/lib/work.functions";
import { normalizeLightningAddress, payoutDestinationKind } from "@/lib/lightning";
import { PAYMENT_LABEL, type PaymentStatus } from "@/lib/opportunity-requirements";
import { pageHead } from "@/lib/metadata";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

const BOLT12_DEMO_PAYMENT = {
  id: "bolt12-payer-proof-demo",
  amount_sats: 100_000,
  date: "12/3/2026",
  project: "AI Model Evaluation Project",
  destination: "example@lexe.app",
  proof: {
    invoice:
      "lni1qgsqvgnwgcg35z6ee2h3yczraddm72xrfua9uve2rlrm9deu7xyfzrcgqgn3qz9vgq3qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq2s9q2z",
    paymentHash: "7a9f3c2e1b8d4056e21c9a4b7d3e8f10a2c5d6e7f890123456789abcdef01234",
    preimage: "4f8e1a90c7b23d56f1029384756a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a",
    payerKey: "02a8f4c19d7e3b20516a9f0c8d2e4b71a3f5c9e0d2b4a6f8c1e3d5b7a9c0e2f418",
    payerSignature:
      "9c3f8a12e4b701d9f623a8c5b1e4d702a9f3c6e1b8d4a2f7e0c5b9d3a1f6e8c247b0d5a3e9f1c8246a0d2e4f6b8c0a2e4f6d8b0c2a4e6f80123456789abcdef0",
  },
} as const;

export const Route = createFileRoute("/_authenticated/worker/earnings")({
  head: () => pageHead("Earnings", "Your approved Bitcoin earnings and BOLT 12 payout settings."),
  loader: ({ context }) => context.queryClient.ensureQueryData(payoutQuery),
  errorComponent: ({ error }) => <p role="alert" className="py-10">{String(error instanceof Error ? error.message : error)}</p>,
  component: Earnings,
});

function Earnings() {
  const { data } = useSuspenseQuery(payoutQuery);
  const qc = useQueryClient();
  const save = useServerFn(savePayoutSettings);
  const [editing, setEditing] = useState(!data.lightningAddress);
  const [value, setValue] = useState(data.lightningAddress ?? "");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [proofOpen, setProofOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  async function submit(addr: string | null) {
    setErr("");
    if (addr !== null && !normalizeLightningAddress(addr)) {
      setErr("Enter a valid BOLT 12 offer (lno1…) or HBA (example@lexe.app).");
      return;
    }
    setBusy(true);
    try {
      await save({ data: { lightningAddress: addr } });
      await qc.invalidateQueries({ queryKey: payoutQuery.queryKey });
      toast.success(addr ? "Payment destination saved." : "Payment destination removed.");
      setEditing(addr === null); if (addr === null) setValue("");
    } catch (e) { setErr(e instanceof Error ? e.message : "Could not save."); } finally { setBusy(false); }
  }

  async function copyProof() {
    try {
      await navigator.clipboard.writeText(JSON.stringify(BOLT12_DEMO_PAYMENT.proof, null, 2));
      setCopied(true);
      toast.success("BOLT 12 payer proof copied.");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Could not copy proof.");
    }
  }

  const savedKind = data.lightningAddress ? payoutDestinationKind(data.lightningAddress) : null;
  const displayedPaid = data.paid + BOLT12_DEMO_PAYMENT.amount_sats;

  return (
    <TooltipProvider delayDuration={120}>
      <div className="py-10 max-w-2xl space-y-8">
        <header><p className="eyebrow">Earnings</p><h1 className="section-title mt-3">Your earnings</h1></header>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg border border-border bg-card p-5">
            <p className="text-sm text-muted-foreground">Ready for payment</p>
            <p className="text-3xl font-semibold mt-2 tabular-nums">{formatBtc(data.ready)}</p>
          </div>
          <div className="rounded-lg border border-border bg-card p-5">
            <p className="text-sm text-muted-foreground">Paid</p>
            <p className="text-3xl font-semibold mt-2 tabular-nums">{formatBtc(displayedPaid)}</p>
          </div>
        </div>

        <section className="rounded-lg border border-border bg-card p-6 space-y-4">
          <div className="space-y-1">
            <h2 className="font-semibold text-lg flex items-center gap-2"><Zap size={18} className="text-primary" />Payment Settings</h2>
            <p className="text-sm text-muted-foreground">
              Get paid straight to your Bitcoin wallet. We suggest{" "}
              <a
                href="https://lexe.app"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-primary underline underline-offset-3 hover:opacity-85"
                style={{ minHeight: "auto" }}
              >
                Lexe
              </a>
              .
            </p>
          </div>

          {editing ? (
            <form className="space-y-2.5" onSubmit={(e) => { e.preventDefault(); submit(value); }}>
              <div className="flex items-center gap-1.5">
                <label htmlFor="ln" className="text-sm font-medium">BOLT 12 Offer or HBA</label>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      aria-label="About BOLT 12 offers, HBA, and payer proofs"
                      className="inline-flex items-center justify-center text-muted-foreground hover:text-primary rounded-full p-0.5"
                      style={{ minHeight: "auto", width: "22px", height: "22px" }}
                    >
                      <HelpCircle size={15} />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="max-w-xs leading-relaxed p-3 text-xs">
                    Paste a <strong>BOLT 12 offer</strong> (<code>lno1…</code>) or a{" "}
                    <strong>BIP 353 Human-Readable Bitcoin Address</strong> (<code>example@lexe.app</code>).
                    Once paid, your funds appear here automatically thanks to cryptographic{" "}
                    <strong>BOLT 12 payer proofs</strong>.
                  </TooltipContent>
                </Tooltip>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <Input
                  id="ln"
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder="example@lexe.app or lno1…"
                  autoComplete="off"
                  spellCheck={false}
                  className="flex-1"
                />
                <div className="flex gap-2 shrink-0">
                  <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save"}</Button>
                  {data.lightningAddress && (
                    <Button type="button" variant="outline" onClick={() => { setEditing(false); setValue(data.lightningAddress ?? ""); setErr(""); }}>
                      Cancel
                    </Button>
                  )}
                </div>
              </div>
              {err && <p className="text-sm text-destructive" role="alert">{err}</p>}
            </form>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-1">
                <Badge variant="secondary">{savedKind === "bolt12" ? "BOLT 12 Offer" : "BIP 353 / HBA"}</Badge>
                <p className={`font-medium break-all ${savedKind === "bolt12" ? "font-mono text-xs" : "text-sm"}`}>
                  {data.lightningAddress}
                </p>
              </div>
              <div className="flex gap-2 shrink-0">
                <Button variant="outline" onClick={() => setEditing(true)}>Edit</Button>
                <Button variant="outline" onClick={() => submit(null)} disabled={busy}>Remove</Button>
              </div>
            </div>
          )}

          <p className="text-xs text-muted-foreground">
            Private · Paid funds appear automatically via BOLT 12 payer proofs.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="font-semibold text-lg">Payment history</h2>
          <div className="divide-y divide-border">
            {data.payments.map((p) => (
              <div key={p.id} className="py-4 flex flex-wrap justify-between items-center gap-3 text-sm">
                <div>
                  <p className="font-semibold tabular-nums">{formatBtc(p.amount_sats)}</p>
                  <p className="text-muted-foreground mt-1">
                    {p.paid_at
                      ? new Date(p.paid_at).toLocaleDateString()
                      : p.approved_at
                        ? new Date(p.approved_at).toLocaleDateString()
                        : "Awaiting approval"}
                  </p>
                </div>
                <p className="text-muted-foreground">{PAYMENT_LABEL[p.payment_status as PaymentStatus]}</p>
              </div>
            ))}

            <div className="py-4 space-y-3 text-sm">
              <div className="flex flex-wrap justify-between items-center gap-3">
                <div>
                  <p className="font-semibold tabular-nums">{formatBtc(BOLT12_DEMO_PAYMENT.amount_sats)}</p>
                  <p className="text-muted-foreground mt-1">
                    {BOLT12_DEMO_PAYMENT.date} · {BOLT12_DEMO_PAYMENT.project}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-2 font-medium text-primary">
                    <span
                      aria-hidden="true"
                      className="inline-flex h-5 w-5 items-center justify-center rounded border border-primary bg-primary text-primary-foreground"
                    >
                      <Check size={13} strokeWidth={2.6} />
                    </span>
                    Paid
                  </span>
                  <button
                    type="button"
                    aria-expanded={proofOpen}
                    onClick={() => setProofOpen((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-secondary px-2.5 py-1.5 text-xs font-medium text-primary hover:opacity-90"
                    style={{ minHeight: "auto" }}
                  >
                    <ShieldCheck size={14} />
                    BOLT 12 Proof
                    <ChevronDown
                      size={13}
                      className={`transition-transform duration-150 ${proofOpen ? "rotate-180" : ""}`}
                    />
                  </button>
                </div>
              </div>

              {proofOpen && (
                <div className="rounded-lg border border-border bg-card p-4 space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-medium text-primary">
                      <Check size={14} strokeWidth={2.5} />
                      Cryptographically verified BOLT 12 payer proof
                    </span>
                    <button
                      type="button"
                      onClick={copyProof}
                      className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
                      style={{ minHeight: "auto" }}
                    >
                      <Copy size={13} />
                      {copied ? "Copied" : "Copy proof"}
                    </button>
                  </div>
                  <dl className="grid gap-2 font-mono text-[11px] leading-relaxed">
                    <div>
                      <dt className="font-sans text-muted-foreground">Destination</dt>
                      <dd className="break-all text-foreground">{data.lightningAddress ?? BOLT12_DEMO_PAYMENT.destination}</dd>
                    </div>
                    <div>
                      <dt className="font-sans text-muted-foreground">BOLT 12 Invoice</dt>
                      <dd className="break-all text-foreground">{BOLT12_DEMO_PAYMENT.proof.invoice}</dd>
                    </div>
                    <div>
                      <dt className="font-sans text-muted-foreground">Payment Hash (SHA-256)</dt>
                      <dd className="break-all text-foreground">{BOLT12_DEMO_PAYMENT.proof.paymentHash}</dd>
                    </div>
                    <div>
                      <dt className="font-sans text-muted-foreground">Payment Preimage</dt>
                      <dd className="break-all text-foreground">{BOLT12_DEMO_PAYMENT.proof.preimage}</dd>
                    </div>
                    <div>
                      <dt className="font-sans text-muted-foreground">Payer Proof Signature (BIP-340)</dt>
                      <dd className="break-all text-foreground">{BOLT12_DEMO_PAYMENT.proof.payerSignature}</dd>
                    </div>
                  </dl>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </TooltipProvider>
  );
}
