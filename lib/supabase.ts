import { createBrowserClient, createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export type Profile = {
  id: string;
  business_name: string | null;
  owner_name: string | null;
  phone: string | null;
  address: string | null;
  gstin: string | null;
  upi_id: string | null;
  upi_name: string | null;
  bank: { account_name?: string; account_no?: string; ifsc?: string } | null;
  logo_url: string | null;
  accent_color: string;
  template: "clean" | "bold" | "compact";
  business_type: "tutor" | "photographer" | "shop" | "freelancer" | "other" | null;
  custom_fields: { key: string; label: string; type: "text" | "number" | "date"; required: boolean }[];
  std_fields: { address: boolean; gstin: boolean; due_date: boolean; terms: boolean };
  default_terms: string | null;
  onboarding_step: number;
  onboarded_at: string | null;
  plan: string;
  pro_until: string | null;
  invoice_seq: number;
  invoice_credits: number;
};

/** Business name plus a way to get paid: the minimum to make an invoice. */
export function isSetUp(p: Pick<Profile, "business_name" | "upi_id" | "bank"> | null) {
  if (!p?.business_name) return false;
  return Boolean(p.upi_id || (p.bank?.account_no && p.bank?.ifsc));
}

/** Browser (client components). */
export function supabaseBrowser() {
  return createBrowserClient(url, anon);
}

/** Server components and route handlers, acting as the signed-in user. */
export async function supabaseServer() {
  const { cookies } = await import("next/headers");
  const store = await cookies();
  return createServerClient(url, anon, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Called from a server component: middleware refreshes the session instead.
        }
      },
    },
  });
}

/** Service role. Server only; bypasses RLS, so always filter by user id yourself. */
export function supabaseAdmin() {
  return createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
}
