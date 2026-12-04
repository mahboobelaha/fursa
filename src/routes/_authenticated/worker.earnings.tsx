import { formatBtc } from "@/lib/bitcoin-format";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { ExternalLink, ShieldCheck, Zap } from "lucide-react";
import { payoutQuery } from "@/lib/work-query";
import { savePayoutSettings } from "@/lib/work.functions";
import { normalizeLightningAddress, payoutDestinationKind } from "@/lib/lightning";
import { PAYMENT_LABEL, type PaymentStatus } from "@/lib/opportunity-requirements";
import { pageHead } from "@/lib/metadata";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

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

  const savedKind = data.lightningAddress ? payoutDestinationKind(data.lightningAddress) : null;

  return (
    <div className="py-10 max-w-2xl space-y-10">
      <header><p className="eyebrow">Earnings</p><h1 className="section-title mt-3">Your earnings</h1></header>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg border border-border bg-card p-5"><p className="text-sm text-muted-foreground">Ready for payment</p><p className="text-3xl font-semibold mt-2">{formatBtc(data.ready)}</p></div>
        <div className="rounded-lg border border-border bg-card p-5"><p className="text-sm text-muted-foreground">Paid</p><p className="text-3xl font-semibold mt-2">{formatBtc(data.paid)}</p></div>
      </div>
      <section className="rounded-lg border border-border bg-card p-6 space-y-4">
        <h2 className="font-semibold text-lg flex items-center gap-2"><Zap size={18} className="text-primary" />Payment Settings</h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Add a <strong>BOLT 12 offer</strong> or <strong>Human-Readable Bitcoin Address (HBA / BIP 353)</strong> to receive approved Bitcoin payments straight to a wallet you control. Need one? We suggest{" "}
          <a
            href="https://lexe.app"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-primary underline underline-offset-3 hover:opacity-85"
          >
            Lexe (lexe.app)
            <ExternalLink size={13} aria-hidden="true" />
          </a>{" "}
          — it supports BOLT 12 offers and HBA out of the box.
        </p>
        {editing ? (
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); submit(value); }}>
            <label htmlFor="ln" className="text-sm font-medium block">BOLT 12 Offer or HBA (BIP 353)</label>
            <Input
              id="ln"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="example@lexe.app or lno1…"
              autoComplete="off"
              spellCheck={false}
            />
            {err && <p className="text-sm text-destructive" role="alert">{err}</p>}
            <div className="flex gap-2">
              <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save"}</Button>
              {data.lightningAddress && <Button type="button" variant="outline" onClick={() => { setEditing(false); setValue(data.lightningAddress ?? ""); setErr(""); }}>Cancel</Button>}
            </div>
          </form>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-1.5">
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
        <div className="flex items-start gap-2.5 rounded-lg bg-secondary/70 p-3.5 text-xs text-foreground leading-relaxed">
          <ShieldCheck size={16} className="text-primary shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            <strong>Verified automatically with BOLT 12 payer proofs:</strong> once you get paid, your funds and paid status will appear right here — cryptographically proven without relying on a bank or middleman.
          </p>
        </div>
        <p className="text-xs text-muted-foreground">Private: never shown to other workers.</p>
      </section>
      <section className="space-y-4">
        <h2 className="font-semibold text-lg">Payment history</h2>
        {!data.payments.length && <p className="text-sm text-muted-foreground">No approved payments yet.</p>}
        <div className="divide-y divide-border">{data.payments.map(p => <div key={p.id} className="py-4 flex flex-wrap justify-between gap-3 text-sm"><div><p className="font-semibold">{formatBtc(p.amount_sats)}</p><p className="text-muted-foreground mt-1">{p.paid_at ? new Date(p.paid_at).toLocaleDateString() : p.approved_at ? new Date(p.approved_at).toLocaleDateString() : "Awaiting approval"}</p></div><p>{PAYMENT_LABEL[p.payment_status as PaymentStatus]}</p></div>)}</div>
      </section>
    </div>
  );
}
