const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2 });

/** ₹1,50,000.00 */
export const formatINR = (n: number) => inr.format(n);

/** 27 Nov 2026, in India time. */
export const formatDate = (d: string | Date) =>
  new Date(d).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" });

/** Today's date in India as YYYY-MM-DD. */
export const todayIST = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

export const round2 = (n: number) => Math.round(n * 100) / 100;

export const lineTotal = (qty: number | null, rate: number | null) => round2((qty ?? 0) * (rate ?? 0));

export const invoiceTotal = (items: { qty: number | null; rate: number | null }[]) =>
  round2(items.reduce((s, i) => s + lineTotal(i.qty, i.rate), 0));

export const invoiceNo = (n: number) => `INV-${String(n).padStart(4, "0")}`;

const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve",
  "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function upTo99(n: number) {
  return n < 20 ? ones[n] : `${tens[Math.floor(n / 10)]}${n % 10 ? " " + ones[n % 10] : ""}`;
}
function upTo999(n: number) {
  const h = Math.floor(n / 100), r = n % 100;
  return [h ? `${ones[h]} Hundred` : "", r ? upTo99(r) : ""].filter(Boolean).join(" ");
}
/** Indian system: crore, lakh, thousand. */
function words(n: number): string {
  if (n === 0) return "Zero";
  const parts: string[] = [];
  const crore = Math.floor(n / 1e7);
  if (crore) parts.push(`${words(crore)} Crore`);
  n %= 1e7;
  const lakh = Math.floor(n / 1e5);
  if (lakh) parts.push(`${upTo99(lakh)} Lakh`);
  n %= 1e5;
  const th = Math.floor(n / 1000);
  if (th) parts.push(`${upTo99(th)} Thousand`);
  n %= 1000;
  if (n) parts.push(upTo999(n));
  return parts.join(" ");
}

/** "Rupees One Lakh Fifty Thousand and Fifty Paise Only" */
export function amountInWords(amount: number) {
  const paise = Math.round(amount * 100) % 100;
  const rupees = Math.floor(Math.round(amount * 100) / 100);
  return `Rupees ${words(rupees)}${paise ? ` and ${upTo99(paise)} Paise` : ""} Only`;
}

/** Footer line on free-plan invoices. */
export function badgeText() {
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  const host = site && !site.includes("localhost") ? new URL(site).host.replace(/^www\./, "") : null;
  return host ? `Made with Dynex · ${host}` : "Made with Dynex";
}
