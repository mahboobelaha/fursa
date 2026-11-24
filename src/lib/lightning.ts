/** Lightning address format: name@domain.tld (LUD-16). Returns normalized address or null. */
export function normalizeLightningAddress(input: string): string | null {
  const v = String(input ?? "").trim().toLowerCase();
  if (v.length > 200) return null;
  return /^[a-z0-9._+-]+@([a-z0-9-]+\.)+[a-z]{2,}$/.test(v) ? v : null;
}
