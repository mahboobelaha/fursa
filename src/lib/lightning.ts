const HBA_RE = /^[a-z0-9._+-]+@([a-z0-9-]+\.)+[a-z]{2,}$/;
const BOLT12_OFFER_RE = /^lno1[qpzry9x8gf2tvdw0s3jn54khce6mua7l]{20,}$/;

/**
 * Normalizes a worker payout destination:
 * - BIP 353 Human-Readable Bitcoin Address (HBA) / Lightning address: example@lexe.app (optional leading ₿)
 * - BOLT 12 offer: lno1... (strips optional BOLT 12 `+` line-wrap separators)
 */
export function normalizeLightningAddress(input: string): string | null {
  const raw = String(input ?? "").trim();
  if (!raw) return null;

  const withoutBtc = raw.replace(/^₿\s*/, "").toLowerCase();
  if (withoutBtc.length <= 200 && HBA_RE.test(withoutBtc)) {
    return withoutBtc;
  }

  const compactOffer = withoutBtc.replace(/\+\s*/g, "");
  if (compactOffer.length <= 2000 && BOLT12_OFFER_RE.test(compactOffer)) {
    return compactOffer;
  }

  return null;
}

export function payoutDestinationKind(value: string): "bolt12" | "hba" {
  return value.toLowerCase().startsWith("lno1") ? "bolt12" : "hba";
}
