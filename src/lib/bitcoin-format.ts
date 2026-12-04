/** BIP 177: show amounts as whole bitcoin base units with the ₿ symbol, e.g. ₿15,000. */
export function formatBtc(amount: number | null | undefined): string {
  return `₿${Math.round(Number(amount ?? 0)).toLocaleString("en-US")}`;
}
