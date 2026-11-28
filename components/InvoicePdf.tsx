import { Document, Font, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { SheetBiz, SheetInvoice } from "@/components/InvoiceSheet";
import { amountInWords, badgeText, formatDate, formatINR, invoiceNo, invoiceTotal, lineTotal } from "@/lib/money";
import { textOn } from "@/lib/color";

let registered = false;
/** Noto Sans for Latin and ₹, Noto Sans Devanagari as fallback so Hindi names don't print as boxes. */
export function registerFonts(base: string) {
  if (registered) return;
  Font.register({ family: "NotoSans", fonts: [{ src: `${base}/fonts/NotoSans-Regular.ttf` }, { src: `${base}/fonts/NotoSans-Bold.ttf`, fontWeight: 700 }] });
  Font.register({ family: "NotoSansDevanagari", fonts: [{ src: `${base}/fonts/NotoSansDevanagari-Regular.ttf` }, { src: `${base}/fonts/NotoSansDevanagari-Bold.ttf`, fontWeight: 700 }] });
  Font.registerHyphenationCallback((w) => [w]);
  registered = true;
}

const FONT = ["NotoSans", "NotoSansDevanagari"];

export default function InvoicePdf({ biz, inv, logo, qr }: { biz: SheetBiz; inv: SheetInvoice; logo: string | null; qr: string | null }) {
  const accent = biz.accent_color || "#111827";
  const on = textOn(accent);
  const t = biz.template || "clean";
  const small = t === "compact";
  const fs = small ? 9 : 10;
  const pad = small ? 28 : 36;
  const total = invoiceTotal(inv.items);
  const no = invoiceNo(inv.number);
  const std = biz.std_fields;
  const bank = biz.bank?.account_no ? biz.bank : null;
  const rows = biz.custom_fields
    .filter((f) => inv.custom_values[f.key])
    .map((f) => ({ label: f.label, value: f.type === "date" ? formatDate(inv.custom_values[f.key]!) : String(inv.custom_values[f.key]) }));

  const s = StyleSheet.create({
    page: { fontFamily: FONT as unknown as string, fontSize: fs, color: "#111827", paddingBottom: pad },
    row: { flexDirection: "row", justifyContent: "space-between" },
    muted: { opacity: 0.75 },
    bold: { fontWeight: 700 },
    cell: { paddingVertical: small ? 4 : 6, paddingHorizontal: small ? 5 : 7 },
  });
  const cols = [{ w: "52%", a: "left" }, { w: "12%", a: "right" }, { w: "18%", a: "right" }, { w: "18%", a: "right" }] as const;

  const From = ({ color }: { color?: string }) => (
    <View style={{ color }}>
      <Text style={{ fontSize: small ? 14 : 17, fontWeight: 700 }}>{biz.business_name}</Text>
      <View style={[s.muted, { marginTop: 3, gap: 1 }]}>
        {biz.owner_name ? <Text>{biz.owner_name}</Text> : null}
        {std.address && biz.address ? <Text>{biz.address}</Text> : null}
        {biz.phone ? <Text>{biz.phone}</Text> : null}
        {std.gstin && biz.gstin ? <Text>GSTIN: {biz.gstin}</Text> : null}
      </View>
    </View>
  );
  const Meta = ({ color }: { color?: string }) => (
    <View style={{ alignItems: "flex-end", color }}>
      <Text style={{ fontSize: small ? 17 : 22, fontWeight: 700 }}>Invoice</Text>
      <Text style={[s.bold, { marginTop: 4 }]}>{no}</Text>
      <Text>Date: {formatDate(inv.date)}</Text>
      {std.due_date && inv.due_date ? <Text>Due: {formatDate(inv.due_date)}</Text> : null}
    </View>
  );
  const Logo = logo ? <Image src={logo} style={{ height: small ? 32 : 42, maxWidth: 130, objectFit: "contain" }} /> : null;

  return (
    <Document title={`${no} ${inv.customer ?? ""}`.trim()} author={biz.business_name ?? undefined} creator="Dynex">
      <Page size="A4" style={s.page}>
        {t === "bold" ? (
          <View style={[s.row, { backgroundColor: accent, color: on, padding: pad, paddingBottom: pad - 8 }]}>
            <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 10, maxWidth: "62%" }}>
              {Logo && <View style={{ backgroundColor: "#ffffff", borderRadius: 5, padding: 4 }}>{Logo}</View>}
              <From color={on} />
            </View>
            <Meta color={on} />
          </View>
        ) : (
          <View style={[s.row, { paddingHorizontal: pad, paddingTop: pad, borderTopWidth: t === "clean" ? 6 : 0, borderTopColor: accent, borderLeftWidth: small ? 5 : 0, borderLeftColor: accent }]}>
            <View style={{ flexDirection: t === "clean" ? "column" : "row", alignItems: "flex-start", gap: 10, maxWidth: "62%" }}>
              {Logo}
              <From />
            </View>
            <Meta color={t === "clean" ? accent : undefined} />
          </View>
        )}

        <View style={[s.row, { paddingHorizontal: pad, paddingTop: small ? 16 : 22 }]}>
          <View>
            <Text style={{ fontSize: fs - 1.5, fontWeight: 700, letterSpacing: 1, opacity: 0.6 }}>BILL TO</Text>
            <Text style={{ fontSize: fs + 2, fontWeight: 700, marginTop: 2 }}>{inv.customer}</Text>
          </View>
          {rows.length > 0 && (
            <View style={{ alignItems: "flex-end", gap: 2 }}>
              {rows.map((r) => <Text key={r.label}><Text style={s.muted}>{r.label}: </Text>{r.value}</Text>)}
            </View>
          )}
        </View>

        <View style={{ paddingHorizontal: pad, paddingTop: small ? 14 : 20 }}>
          <View style={{ flexDirection: "row", backgroundColor: t === "clean" ? "#f3f4f6" : accent, color: t === "clean" ? "#111827" : on }}>
            {["Description", "Qty", "Rate", "Amount"].map((h, i) => (
              <Text key={h} style={[s.cell, s.bold, { width: cols[i].w, textAlign: cols[i].a }]}>{h}</Text>
            ))}
          </View>
          {inv.items.map((it, i) => (
            <View key={i} wrap={false} style={{ flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#e5e7eb" }}>
              <Text style={[s.cell, { width: cols[0].w }]}>{it.description}</Text>
              <Text style={[s.cell, { width: cols[1].w, textAlign: "right" }]}>{it.qty ?? ""}</Text>
              <Text style={[s.cell, { width: cols[2].w, textAlign: "right" }]}>{it.rate == null ? "" : formatINR(it.rate)}</Text>
              <Text style={[s.cell, { width: cols[3].w, textAlign: "right" }]}>{formatINR(lineTotal(it.qty, it.rate))}</Text>
            </View>
          ))}
          <View style={{ alignItems: "flex-end", marginTop: 10 }}>
            <View style={[s.row, { width: 210, borderTopWidth: 2, borderTopColor: accent, paddingTop: 6 }]}>
              <Text style={{ fontSize: fs + 3, fontWeight: 700 }}>Total</Text>
              <Text style={{ fontSize: fs + 3, fontWeight: 700 }}>{formatINR(total)}</Text>
            </View>
            <Text style={[s.muted, { marginTop: 4 }]}>{amountInWords(total)}</Text>
          </View>
        </View>

        <View style={{ flexGrow: 1 }} />

        <View wrap={false} style={[s.row, { paddingHorizontal: pad, alignItems: "flex-end", gap: 20 }]}>
          <View style={{ maxWidth: 320, gap: 2 }}>
            {inv.payment_mode ? <Text><Text style={s.bold}>Payment mode: </Text>{inv.payment_mode}</Text> : null}
            {bank && (
              <View style={{ marginTop: 6, gap: 1 }}>
                <Text style={s.bold}>Bank transfer</Text>
                {bank.account_name ? <Text>{bank.account_name}</Text> : null}
                <Text>A/c {bank.account_no} · IFSC {bank.ifsc}</Text>
              </View>
            )}
            {std.terms && biz.default_terms ? <Text style={{ marginTop: 6 }}><Text style={s.bold}>Terms: </Text>{biz.default_terms}</Text> : null}
            {inv.notes ? <Text style={{ marginTop: 6 }}><Text style={s.bold}>Notes: </Text>{inv.notes}</Text> : null}
          </View>
          {biz.upi_id && qr && (
            <View style={{ alignItems: "center" }}>
              <Image src={qr} style={{ width: small ? 90 : 106, height: small ? 90 : 106 }} />
              <Text style={[s.bold, { marginTop: 4 }]}>Scan to pay {formatINR(total)}</Text>
              <Text style={s.muted}>{biz.upi_id}</Text>
            </View>
          )}
        </View>
        {inv.show_badge ? <Text fixed style={{ position: "absolute", bottom: 12, left: 0, right: 0, textAlign: "center", fontSize: fs - 2, color: "#9ca3af" }}>{badgeText()}</Text> : null}
      </Page>
    </Document>
  );
}
