export const UPI_ID_RE = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9.-]{1,63}$/;
export const IFSC_RE = /^[A-Z]{4}0[A-Z0-9]{6}$/;
export const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

/** Reads a scanned "upi://pay?pa=...&pn=..." string. Returns null if it isn't a UPI payment QR. */
export function parseUpiQr(text: string): { upi_id: string; upi_name: string | null } | null {
  if (!/^upi:\/\/pay\?/i.test(text.trim())) return null;
  const params = new URLSearchParams(text.trim().replace(/^upi:\/\/pay\?/i, ""));
  const pa = params.get("pa")?.trim();
  if (!pa || !UPI_ID_RE.test(pa)) return null;
  return { upi_id: pa, upi_name: params.get("pn")?.trim() || null };
}

/** Payment link with the exact amount, for the per-invoice QR. */
export function upiLink(o: { upi_id: string; name: string; amount: number; note: string }) {
  const enc = encodeURIComponent;
  return `upi://pay?pa=${o.upi_id}&pn=${enc(o.name)}&am=${o.amount.toFixed(2)}&cu=INR&tn=${enc(o.note)}`;
}
