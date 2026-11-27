import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase";

// Google sends the user back here with ?code=... after sign-in.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  if (code) {
    const supabase = await supabaseServer();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL("/app", url.origin)); // middleware sends new users on to /onboarding
    console.error("auth callback:", error.message);
  }
  return NextResponse.redirect(new URL("/login?error=1", url.origin));
}
