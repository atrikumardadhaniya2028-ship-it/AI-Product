import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSetUp } from "@/lib/supabase";

export async function middleware(req: NextRequest) {
  let res = NextResponse.next({ request: req });
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });

  const { data: { user } } = await supabase.auth.getUser();
  const path = req.nextUrl.pathname;
  const go = (to: string) => {
    const r = NextResponse.redirect(new URL(to, req.url));
    res.cookies.getAll().forEach((c) => r.cookies.set(c));
    return r;
  };

  if (path === "/login") return user ? go("/app") : res;
  if (!user) return go("/login");

  // Signed in. Onboarding itself is always reachable; everything else needs the minimum setup.
  if (path.startsWith("/onboarding")) return res;
  const { data: profile } = await supabase.from("profiles").select("business_name, upi_id, bank").eq("id", user.id).single();
  if (!isSetUp(profile)) return go("/onboarding");
  return res;
}

// Public pages (/, /privacy, /api, assets) never run this.
export const config = {
  matcher: ["/login", "/app/:path*", "/onboarding/:path*", "/settings/:path*", "/invoices/:path*"],
};
