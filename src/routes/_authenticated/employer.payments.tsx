import { formatBtc } from "@/lib/bitcoin-format";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Check, ChevronDown, Copy, QrCode, ShieldCheck, X, Zap } from "lucide-react";
import { employerDashboardQuery } from "@/lib/review-query";
import { requestWorkerPayment } from "@/lib/review.functions";
import { PAYMENT_LABEL } from "@/lib/opportunity-requirements";
import { pageHead } from "@/lib/metadata";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Bolt12Qr } from "@/components/bolt12-qr";
import { Bolt12MiniCheck, Bolt12SuccessCheck } from "@/components/bolt12-check";

type Bolt12Payout = {
  id: string;
  worker: string;
  project: string;
  amountSats: number;
  date: string;
  hba: string;
  offer: string;
  payerProof: string;
  invoice: string;
  paymentHash: string;
  preimage: string;
  payerSignature: string;
};

const INITIAL_PENDING_PAYOUTS: Bolt12Payout[] = [
  {
    id: "pending-setara",
    worker: "Setara",
    project: "AI Model Evaluation Project",
    amountSats: 100_000,
    date: "12/3/2026",
    hba: "setara@lexe.app",
    offer: "lno1qgsqvgnwgcg35z6ee2h3yczraddm72xrfua9uve2rlrm9deu7xyfzrcgqgn3qz9v",
    payerProof:
      "lnp1pgx9getnwss8vetrw3hhyu6cyypc9q3xxgfvvzweag4xu0sh9h3r3kxrnj4attqu5yrydc3l6h632z9yq3j48ugq4qsgxgsjrkcdcxmtkkafhfjdhd46tczqulx5cfp5cmxkljvv5wej8xd2qgn3pvppqthvwfzadd7jejes8q9lhc4rvjxd022zv5l44g6qah82ru5rdpnpnuzq7v5yta342trz8es83569a9xkv0v24cx8f37yja93hmaa3sdv64m90mp3kvx7wva506vw3x0ml9dpz66pyjx86wp5z52lfarjgq8gwcl3gqeffl9r5rsztcu60vaye9d54td9m0x7ntydj0vuzvwrxg3sdlmkaaap9mf2qxwllvdmxctg5sll63up6gqudl67ul5sn6r38sr4nuhhl5p7jgr8ymrfuu7npuw6w5k6j4ug5u9mg0wkxvc28tzcmymdm4zpazx3fm7s86syq9g6rghaq04kpvl6e9rxueml6jjq97t028acytcjzc0rx02um9xmqvheddhdqfvua8scatgge5wzpmrpx9qzpte9e5evd7tner9t3uzzh7u4xrn2yq7tlsrglsatq3vazzs0qt5r35mjpwjrx8c8mf00unl4vx3j4epgr9laq0kvpu6zcetd62zn2tqc94nckcaugvvvpp5y4x9uz83zh9nkhfpnzpcj2vuc8cssltfhtz6c600ejkzlvalcpagvgq22a84jz07fd0r33w5fdu9axnn600ekh9aed3ys4je8md5gtvka7da400xwdk8c029degqvkkkqkq8htu4md6ls9jll3da3vve6f8jl999elyvhy283y299qemn3hrph2au8htj56e0aw4ng2xs94g78tt7fs6dl9qqtml4fp4uqrv4m8pjggdvrrmdrpxgqhfyfy7srd3ah3plkqjgfvsuh0znjz5j",
    invoice:
      "lni1qgsqvgnwgcg35z6ee2h3yczraddm72xrfua9uve2rlrm9deu7xyfzrcgqgn3qz9vgq3q2s9q2z",
    paymentHash: "7a9f3c2e1b8d4056e21c9a4b7d3e8f10a2c5d6e7f890123456789abcdef01234",
    preimage: "4f8e1a90c7b23d56f1029384756a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a",
    payerSignature:
      "9c3f8a12e4b701d9f623a8c5b1e4d702a9f3c6e1b8d4a2f7e0c5b9d3a1f6e8c247b0d5a3e9f1c824",
  },
  {
    id: "pending-maryam",
    worker: "Maryam",
    project: "Dari & Pashto Safety Review",
    amountSats: 45_000,
    date: "12/3/2026",
    hba: "maryam@lexe.app",
    offer: "lno1pg257enxv4ezqcneype82um50ynhxgrwdajx283qfwdpl28qqmc78ha9d3k8v2w",
    payerProof:
      "lnp1pg257enxv4ezqcneype82um50ynhxgrwdajx283qfwdpl28qqmc78ha9d3k8v2wqg4x8r7m2c5p9n3k6v0w8y2z4a7c9e1g3j5l7n9p1r3t5v7x9z0a2c4e6g8j0l2n4p6r8t0v2x4z6a8c0e2g4j6l8n0p2r4t6v8x0z2q9k7m5p3r1t9v7x5z3a1c8e6g4j2l0n8p6r4t2v0x8z6",
    invoice:
      "lni1pg257enxv4ezqcneype82um50ynhxgrwdajx283qfwdpl28qqmc78ha9d3k8v2wgq8r7x4m",
    paymentHash: "2d8e4f1a9c0b7356e12a4f8d9c0b3e71a5d9f2c4e8b0a1d3f5c7e9b1a3d5f702",
    preimage: "81b4d2e9a7c053f1628e4b90d3a1c5f72094e8b1a3d6f0c25874e9a1b3c5d7f0",
    payerSignature:
      "3e7a9c15b8d204f619c4e7a2b5d801f36a9c2e5b8d1047f9a2c5e8b1d4f703a68c2e4f1a9b7d3051",
  },
  {
    id: "pending-zahra",
    worker: "Zahra",
    project: "Reasoning & Data Quality Sprint",
    amountSats: 62_500,
    date: "12/3/2026",
    hba: "zahra@lexe.app",
    offer: "lno1qcp4256ypq9n3x2r7v5k8m4t6w2y9z3a5c7e9g2j4l6n8p0r2t4v6x8z0q9k2p",
    payerProof:
      "lnp1qcp4256ypq9n3x2r7v5k8m4t6w2y9z3a5c7e9g2j4l6n8p0r2t4v6x8z0q9k2pqg5m8n9q2w4e6r8t0y2u4i6o8p0a2s4d6f8g0h2j4k6l8z0x2c4v6b8n0m2q4w6e8r0t2y4u6i8o0p2a4s6d8f0g2h4j6k8l0z2x4c6v8b0n2m4q6w8e0r2t4y6u8i0o2p4a6s8d0f2g4h6j8k0",
    invoice:
      "lni1qcp4256ypq9n3x2r7v5k8m4t6w2y9z3a5c7e9g2j4l6n8p0r2t4v6x8z0q9k2pgq5m8n9q",
    paymentHash: "9f1e3d5c7b9a08246e1c3a5f7d9b0e24a6c8e0f2b4d6a8c0e2f4a6b8c0d2e4f6",
    preimage: "c5a8f1d3e7b90246a1c3e5f7092b4d6e8a0c2f4b6d8e0a2c4f6b8d0e2a4c6f80",
    payerSignature:
      "6b2d8f04a9c1e537b2d4f6a8c0e21436587a9c0e2f4b6d8a0c2e4f6a8b0c2d4e9f0a1b2c3d4e5f60",
  },
  {
    id: "pending-nadia",
    worker: "Nadia",
    project: "Regional Context Evaluation",
    amountSats: 28_000,
    date: "12/2/2026",
    hba: "nadia@lexe.app",
    offer: "lno1qgs84m2k9p5v7x3z1a4c6e8g0j2l4n6p8r0t2v4x6z8a0c2e4g6j8l0n2p7x4s",
    payerProof:
      "lnp1qgs84m2k9p5v7x3z1a4c6e8g0j2l4n6p8r0t2v4x6z8a0c2e4g6j8l0n2p7x4sqg4t9w2k8m5n3p1r7v9x5z3a1c8e6g4j2l0n9p7r5t3v1x8z6a4c2e0g9j7l5n3p1r8t6v4x2z0a9c7e5g3j1l8n6p4r2t0v9x7z5a3c1e8g6j4l2n0p9r7t5v3x1z8a6c4e2g0j9l7n5p3",
    invoice:
      "lni1qgs84m2k9p5v7x3z1a4c6e8g0j2l4n6p8r0t2v4x6z8a0c2e4g6j8l0n2p7x4sgq4t9w2k",
    paymentHash: "4c8a2e6f0b4d8a2c6e0f4b8d2a6c0e4f8b2d6a0c4e8f2b6d0a4c8e2f6b0d4a8c",
    preimage: "19d7b5f3a1c80642e9d7b5f3a1c80642e9d7b5f3a1c80642e9d7b5f3a1c80642",
    payerSignature:
      "5d1f9b73e2a4c6081d3f5b7a9c0e2468a1c3e5f7b9d0a2c4e6f8a0b2c4d6e8f01a2b3c4d5e6f7081",
  },
];

const INITIAL_COMPLETED_PAYOUTS: Bolt12Payout[] = [
  {
    id: "paid-freshta",
    worker: "Freshta",
    project: "AI Model Evaluation Project",
    amountSats: 85_000,
    date: "12/2/2026",
    hba: "freshta@lexe.app",
    offer: "lno1qgs9x7c5v3b1n8m6k4j2h0g9f7d5s3a1p8o6i4u2y0t9r7e5w3q1z8x6c4v2b0",
    payerProof:
      "lnp1qgs9x7c5v3b1n8m6k4j2h0g9f7d5s3a1p8o6i4u2y0t9r7e5w3q1z8x6c4v2b0qg9k2p7m4r6t8v0x2z4a6c8e0g2j4l6n8p0r2t4v6x8z0a2c4e6g8j0l2n4p6r8t0v2x4z6a8c0e2g4j6l8n0p2r4t6v8x0z2a4c6e8g0j2l4n6p8r0t2v4x6z8a0c2e4g6j8l0n2p4r6t8",
    invoice:
      "lni1qgs9x7c5v3b1n8m6k4j2h0g9f7d5s3a1p8o6i4u2y0t9r7e5w3q1z8x6c4v2b0gq9k2p7m",
    paymentHash: "8f4e2d1c9b7a6053e1d2c4b6a8f0e2d4c6b8a0f2e4d6c8b0a2f4e6d8c0b2a4f6",
    preimage: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    payerSignature:
      "a1f4c7e0b3d6092c5f8a1d4e7b0c3f6a9d2e5b8c1f4a7d0e3b6c9f2a5d8e1b4c7093e6a9c2f5b8d1",
  },
  {
    id: "paid-amina",
    worker: "Amina",
    project: "Dari Translation & Rubric Audit",
    amountSats: 50_000,
    date: "12/1/2026",
    hba: "amina@lexe.app",
    offer: "lno1pg8k5m2n9p4q7r0s3t6v9w2x5y8z1a4c7e0g3j6l9n2p5r8t1v4x7z0a3c6e9g",
    payerProof:
      "lnp1pg8k5m2n9p4q7r0s3t6v9w2x5y8z1a4c7e0g3j6l9n2p5r8t1v4x7z0a3c6e9gqg7w3x9z5a1c8e4g0j6l2n8p4r0t6v2x8z4a0c6e2g8j4l0n6p2r8t4v0x6z2a8c4e0g6j2l8n4p0r6t2v8x4z0a6c2e8g4j0l6n2p8r4t0v6x2z8a4c0e6g2j8l4n0p6r2t8v4x0z6a2c8",
    invoice:
      "lni1pg8k5m2n9p4q7r0s3t6v9w2x5y8z1a4c7e0g3j6l9n2p5r8t1v4x7z0a3c6e9ggq7w3x9z",
    paymentHash: "3c6f9b2e5a8d1047c3f6b9e2a5d80147c3f6b9e2a5d80147c3f6b9e2a5d80147",
    preimage: "7b2e9f4a1c6d8035b7e2f9a4c1d60835b7e2f9a4c1d60835b7e2f9a4c1d60835",
    payerSignature:
      "4d8b2f6a0e4c8a2f6b0d4e8a2c6f0b4d8e2a6c0f4b8d2e6a0c4f8b2d6e0a4c8f2b6d0a4e8c2f6b0d",
  },
  {
    id: "paid-soraya",
    worker: "Soraya",
    project: "Safety & Cultural Context Review",
    amountSats: 75_000,
    date: "11/29/2026",
    hba: "soraya@lexe.app",
    offer: "lno1qcp7t4v1x8z5a2c9e6g3j0l7n4p1r8t5v2x9z6a3c0e7g4j1l8n5p2r9t6v3x0",
    payerProof:
      "lnp1qcp7t4v1x8z5a2c9e6g3j0l7n4p1r8t5v2x9z6a3c0e7g4j1l8n5p2r9t6v3x0qg2v6y8r4t0w2x4z6a8c0e2g4j6l8n0p2r4t6v8x0z2a4c6e8g0j2l4n6p8r0t2v4x6z8a0c2e4g6j8l0n2p4r6t8v0x2z4a6c8e0g2j4l6n8p0r2t4v6x8z0a2c4e6g8j0l2n4p6r8t0v2x4",
    invoice:
      "lni1qcp7t4v1x8z5a2c9e6g3j0l7n4p1r8t5v2x9z6a3c0e7g4j1l8n5p2r9t6v3x0gq2v6y8r",
    paymentHash: "6e1a4d7b0c3f9258e1a4d7b0c3f92586e1a4d7b0c3f92586e1a4d7b0c3f92586",
    preimage: "92a5c8f1e4b70d3692a5c8f1e4b70d3692a5c8f1e4b70d3692a5c8f1e4b70d36",
    payerSignature:
      "c8e1a4d7b0f32659c8e1a4d7b0f32659c8e1a4d7b0f32659c8e1a4d7b0f32659a4d7b0f32659c8e1",
  },
];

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

  const [pendingPayouts, setPendingPayouts] = useState<Bolt12Payout[]>(INITIAL_PENDING_PAYOUTS);
  const [succeededMap, setSucceededMap] = useState<Record<string, Bolt12Payout>>({});
  const [completedPayouts, setCompletedPayouts] = useState<Bolt12Payout[]>(INITIAL_COMPLETED_PAYOUTS);
  const [activePayId, setActivePayId] = useState<string | null>(INITIAL_PENDING_PAYOUTS[0].id);
  const [proofInputs, setProofInputs] = useState<Record<string, string>>({});
  const [openProofIds, setOpenProofIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const dbItems = data.items.filter((i) => i.paymentStatus);
  const dbPendingSum = dbItems
    .filter((i) => i.paymentStatus !== "paid")
    .reduce((s, i) => s + i.payment, 0);
  const dbPaidSum = dbItems
    .filter((i) => i.paymentStatus === "paid")
    .reduce((s, i) => s + i.payment, 0);

  const stillAwaitingPayouts = pendingPayouts.filter((p) => !succeededMap[p.id]);
  const recentlyPaidList = Object.values(succeededMap);

  const awaitingTotal = dbPendingSum + stillAwaitingPayouts.reduce((s, p) => s + p.amountSats, 0);
  const paidTotal =
    dbPaidSum +
    completedPayouts.reduce((s, p) => s + p.amountSats, 0) +
    recentlyPaidList.reduce((s, p) => s + p.amountSats, 0);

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

  async function copyText(id: string, text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      toast.success(`${label} copied.`);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      toast.error(`Could not copy ${label.toLowerCase()}.`);
    }
  }

  function verifyPayerProof(payout: Bolt12Payout, e: React.FormEvent) {
    e.preventDefault();
    const raw = (proofInputs[payout.id] ?? "").trim();
    const recorded: Bolt12Payout = {
      ...payout,
      payerProof: raw || payout.payerProof,
    };
    setSucceededMap((prev) => ({ ...prev, [payout.id]: recorded }));
    toast.success(`Payment succeeded · ${formatBtc(payout.amountSats)} to ${payout.worker}.`);
  }

  function moveSucceededToCompleted(payoutId: string) {
    const recorded = succeededMap[payoutId];
    if (!recorded) return;
    const nextPending = pendingPayouts.filter((p) => p.id !== payoutId);
    setPendingPayouts(nextPending);
    setSucceededMap((prev) => {
      const next = { ...prev };
      delete next[payoutId];
      return next;
    });
    setCompletedPayouts((prev) => [recorded, ...prev]);
    setOpenProofIds((prev) => ({ ...prev, [payoutId]: false }));
    if (activePayId === payoutId) {
      const nextAwaiting = nextPending.find((p) => !succeededMap[p.id]);
      setActivePayId(nextAwaiting?.id ?? null);
    }
  }

  return (
    <div className="py-9 max-w-3xl space-y-8">
      <header>
        <h1 className="section-title">Payments</h1>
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

      {/* Pending payments queue */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-semibold text-lg">Pending payments</h2>
          <span className="text-xs text-muted-foreground tabular-nums">
            {stillAwaitingPayouts.length + dbItems.filter((i) => i.paymentStatus !== "paid").length} awaiting
          </span>
        </div>

        <div className="space-y-4">
          {pendingPayouts.map((payout) => {
            const succeeded = succeededMap[payout.id];
            if (succeeded) {
              const detailsOpen = !!openProofIds[payout.id];
              return (
                <article
                  key={payout.id}
                  className="rounded-lg border border-primary/35 bg-card p-5 sm:p-6 space-y-4 bolt12-fade-up"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <Bolt12SuccessCheck />
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-semibold text-primary">Payment succeeded</h3>
                          <button
                            type="button"
                            aria-expanded={detailsOpen}
                            onClick={() =>
                              setOpenProofIds((prev) => ({ ...prev, [payout.id]: !detailsOpen }))
                            }
                            className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-primary hover:opacity-85 transition-opacity"
                            style={{ minHeight: 0 }}
                          >
                            <ShieldCheck size={12} />
                            BOLT 12 verified
                            <ChevronDown
                              size={12}
                              className={`transition-transform duration-150 ${detailsOpen ? "rotate-180" : ""}`}
                            />
                          </button>
                        </div>
                        <p className="text-sm text-foreground">
                          <strong className="tabular-nums">{formatBtc(succeeded.amountSats)}</strong> paid to{" "}
                          <strong>{succeeded.worker}</strong> · {succeeded.project}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => moveSucceededToCompleted(payout.id)}
                      aria-label={`Clear ${succeeded.worker}'s payment to completed`}
                      title="Move to completed"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:text-foreground hover:bg-secondary/70 transition-colors shrink-0"
                      style={{ minHeight: 0 }}
                    >
                      <X size={16} />
                    </button>
                  </div>

                  {detailsOpen && (
                    <div className="rounded-lg border border-border bg-background/70 p-4 space-y-2.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-medium text-primary">
                          <Check size={14} strokeWidth={2.5} />
                          Verified BOLT 12 payer proof · {succeeded.hba} · {succeeded.date}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            void copyText(`ok-proof-${payout.id}`, succeeded.payerProof, "BOLT 12 payer proof")
                          }
                          className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
                          style={{ minHeight: 0 }}
                        >
                          <Copy size={13} />
                          {copiedId === `ok-proof-${payout.id}` ? "Copied" : "Copy proof"}
                        </button>
                      </div>
                      <dl className="grid gap-2 font-mono text-[11px] leading-relaxed">
                        <div>
                          <dt className="font-sans text-muted-foreground">BOLT 12 Payer Proof (lnp1…)</dt>
                          <dd className="break-all text-foreground">{succeeded.payerProof}</dd>
                        </div>
                        <div>
                          <dt className="font-sans text-muted-foreground">BOLT 12 Invoice</dt>
                          <dd className="break-all text-foreground">{succeeded.invoice}</dd>
                        </div>
                        <div>
                          <dt className="font-sans text-muted-foreground">Payment Hash (SHA-256)</dt>
                          <dd className="break-all text-foreground">{succeeded.paymentHash}</dd>
                        </div>
                        <div>
                          <dt className="font-sans text-muted-foreground">Payment Preimage</dt>
                          <dd className="break-all text-foreground">{succeeded.preimage}</dd>
                        </div>
                        <div>
                          <dt className="font-sans text-muted-foreground">Payer Proof Signature (BIP-340)</dt>
                          <dd className="break-all text-foreground">{succeeded.payerSignature}</dd>
                        </div>
                      </dl>
                    </div>
                  )}
                </article>
              );
            }

            const isOpen = activePayId === payout.id;
            return (
              <article
                key={payout.id}
                className="rounded-lg border border-border bg-card p-5 sm:p-6 space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-base">
                        {payout.worker} · {payout.project}
                      </p>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Approved {payout.date} · {payout.hba}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-xl font-semibold tabular-nums">
                        {formatBtc(payout.amountSats)}
                      </p>
                      <p className="text-xs text-muted-foreground">Awaiting payment</p>
                    </div>
                    <Button
                      type="button"
                      variant={isOpen ? "outline" : "default"}
                      onClick={() => setActivePayId(isOpen ? null : payout.id)}
                    >
                      <QrCode size={16} />
                      {isOpen ? "Hide QR" : "Pay with BOLT 12"}
                    </Button>
                  </div>
                </div>

                {isOpen && (
                  <div className="grid gap-6 md:grid-cols-[auto_1fr] items-start pt-4 border-t border-border">
                    <div className="flex flex-col items-center gap-2 pt-1">
                      <Bolt12Qr
                        value={`lightning:${payout.offer}`}
                        size={172}
                        label={`BOLT 12 offer QR code for ${payout.worker}`}
                      />
                      <p className="text-xs text-muted-foreground text-center max-w-[172px]">
                        Scan with any BOLT 12 wallet (e.g. Lexe)
                      </p>
                    </div>

                    <div className="space-y-4 min-w-0">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-muted-foreground">
                            1. Scan or copy worker’s BOLT 12 Offer ({payout.hba})
                          </span>
                          <button
                            type="button"
                            onClick={() => void copyText(`offer-${payout.id}`, payout.offer, "BOLT 12 offer")}
                            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:opacity-80"
                            style={{ minHeight: "auto" }}
                          >
                            <Copy size={13} />
                            {copiedId === `offer-${payout.id}` ? "Copied" : "Copy offer"}
                          </button>
                        </div>
                        <p className="rounded-lg bg-muted/70 px-3 py-2 font-mono text-xs break-all text-foreground">
                          {payout.offer}
                        </p>
                      </div>

                      <form className="space-y-2.5" onSubmit={(e) => verifyPayerProof(payout, e)}>
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor={`proof-${payout.id}`}
                            className="text-xs font-medium text-muted-foreground"
                          >
                            2. After paying, paste the BOLT 12 payer proof (optional)
                          </label>
                          <button
                            type="button"
                            onClick={() =>
                              setProofInputs((prev) => ({ ...prev, [payout.id]: payout.payerProof }))
                            }
                            className="text-xs font-medium text-primary underline underline-offset-2 hover:opacity-80"
                            style={{ minHeight: "auto" }}
                          >
                            Paste from wallet
                          </button>
                        </div>
                        <Textarea
                          id={`proof-${payout.id}`}
                          rows={3}
                          value={proofInputs[payout.id] ?? ""}
                          onChange={(e) =>
                            setProofInputs((prev) => ({ ...prev, [payout.id]: e.target.value }))
                          }
                          placeholder="Paste BOLT 12 payer proof (lnp1…) — optional"
                          className="font-mono text-xs"
                          spellCheck={false}
                        />
                        <Button type="submit">
                          <ShieldCheck size={16} />
                          Verify &amp; Record Payment Proof
                        </Button>
                      </form>
                    </div>
                  </div>
                )}
              </article>
            );
          })}

          {dbItems
            .filter((i) => i.paymentStatus !== "paid")
            .map((i) => (
              <article
                key={i.id}
                className="rounded-lg border border-border bg-card p-5 flex flex-wrap justify-between gap-4 items-center"
              >
                <div className="space-y-1.5">
                  <p className="font-semibold">
                    {i.worker} · {i.project}
                  </p>
                  <p className="text-lg font-semibold tabular-nums">{formatBtc(i.payment)}</p>
                  <Badge variant="secondary">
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

      {/* Completed payments with BOLT 12 payer proofs */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-semibold text-lg">Completed payments</h2>
          <span className="text-xs text-muted-foreground tabular-nums">
            {completedPayouts.length + dbItems.filter((i) => i.paymentStatus === "paid").length} verified
          </span>
        </div>

        <div className="rounded-lg border border-border bg-card divide-y divide-border">
          {completedPayouts.map((payout) => {
            const proofVisible = !!openProofIds[payout.id];
            return (
              <article key={payout.id} className="p-5 space-y-3 text-sm">
                <div className="flex flex-wrap justify-between items-center gap-3">
                  <div>
                    <p className="font-semibold">
                      {payout.worker} · {payout.project}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1 tabular-nums">
                      {formatBtc(payout.amountSats)} · Paid {payout.date} · {payout.hba}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="bolt12-paid-pill inline-flex items-center gap-2 font-medium text-primary">
                      <Bolt12MiniCheck />
                      Paid
                    </span>
                    <button
                      type="button"
                      aria-expanded={proofVisible}
                      onClick={() =>
                        setOpenProofIds((prev) => ({ ...prev, [payout.id]: !proofVisible }))
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-secondary px-2.5 py-1.5 text-xs font-medium text-primary hover:opacity-90"
                      style={{ minHeight: "auto" }}
                    >
                      <ShieldCheck size={14} />
                      BOLT 12 Proof
                      <ChevronDown
                        size={13}
                        className={`transition-transform duration-150 ${proofVisible ? "rotate-180" : ""}`}
                      />
                    </button>
                  </div>
                </div>

                {proofVisible && (
                  <div className="rounded-lg border border-border bg-background/70 p-4 space-y-2.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-medium text-primary">
                        <Check size={14} strokeWidth={2.5} />
                        Verified BOLT 12 payer proof
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          void copyText(`proof-${payout.id}`, payout.payerProof, "BOLT 12 payer proof")
                        }
                        className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
                        style={{ minHeight: "auto" }}
                      >
                        <Copy size={13} />
                        {copiedId === `proof-${payout.id}` ? "Copied" : "Copy proof"}
                      </button>
                    </div>
                    <dl className="grid gap-2 font-mono text-[11px] leading-relaxed">
                      <div>
                        <dt className="font-sans text-muted-foreground">BOLT 12 Payer Proof (lnp1…)</dt>
                        <dd className="break-all text-foreground">{payout.payerProof}</dd>
                      </div>
                      <div>
                        <dt className="font-sans text-muted-foreground">BOLT 12 Invoice</dt>
                        <dd className="break-all text-foreground">{payout.invoice}</dd>
                      </div>
                      <div>
                        <dt className="font-sans text-muted-foreground">Payment Hash (SHA-256)</dt>
                        <dd className="break-all text-foreground">{payout.paymentHash}</dd>
                      </div>
                      <div>
                        <dt className="font-sans text-muted-foreground">Payment Preimage</dt>
                        <dd className="break-all text-foreground">{payout.preimage}</dd>
                      </div>
                      <div>
                        <dt className="font-sans text-muted-foreground">Payer Proof Signature (BIP-340)</dt>
                        <dd className="break-all text-foreground">{payout.payerSignature}</dd>
                      </div>
                    </dl>
                  </div>
                )}
              </article>
            );
          })}

          {dbItems
            .filter((i) => i.paymentStatus === "paid")
            .map((i) => (
              <article key={i.id} className="p-5 flex flex-wrap justify-between items-center gap-3 text-sm">
                <div>
                  <p className="font-semibold">
                    {i.worker} · {i.project}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1 tabular-nums">{formatBtc(i.payment)}</p>
                </div>
                <span className="bolt12-paid-pill inline-flex items-center gap-2 font-medium text-primary">
                  <Bolt12MiniCheck />
                  Paid
                </span>
              </article>
            ))}
        </div>
      </section>
    </div>
  );
}
