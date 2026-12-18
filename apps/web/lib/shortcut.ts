// Keep these expressions compatible with Shortcuts' Match Text (ICU).
// Each captures just the debit in group 1. Never search for arbitrary numbers.
const baht = "(?:[0-9]{1,3}(?:,[0-9]{3}){1,3}|[0-9]{1,10})(?:\\.[0-9]{1,2})?";
const debit = "(" + baht + ")";
const start = "^(?![\\s\\S]*\\b(?:[Oo][Tt][Pp]|[Pp][Ii][Nn])\\b)\\s*";
export const cardPattern = start + "[0-9]{2}/[0-9]{2}\\s+[0-9]{2}:[0-9]{2}\\s+You used Be1st No\\.\\s+x['’]?[0-9]{4}\\s+at\\s+(?:(?!\\bAmt\\s)[^\\r\\n])+?\\s+Amt\\s+" + debit + "\\s+bt\\s*$";
// Validate the rest of the alert without including the balance in the match.
export const mobilePattern = start + "Withdrawal/transfer/payment from your account x[0-9]{4}\\s+of Bt\\s+" + debit + "(?=\\s+via MOBILE;\\s*the available balance is Bt\\s+" + baht + "\\s*$)";

export const cardExample = "12/01 08:45 You used Be1st No. x'0000 at TEST*SHOP Amt 248.00 bt";
export const mobileExample = "Withdrawal/transfer/payment from your account x0000 of Bt 2,000 via MOBILE; the available balance is Bt 98765.43";

export function readShortcutAmount(body: unknown): string | null {
  if (!body || typeof body !== "object" || Object.keys(body).length !== 1 || !("amount" in body)) return null;
  const value = body.amount;
  if (typeof value !== "string" && typeof value !== "number") return null;
  const text = String(value);
  return /^(?:0|[1-9][0-9]{0,9})(?:\.[0-9]{1,2})?$/.test(text) && Number(text) > 0 ? text : null;
}
