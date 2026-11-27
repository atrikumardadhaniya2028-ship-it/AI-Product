"use client";
import { supabaseBrowser } from "@/lib/supabase";

export default function SignOut() {
  return (
    <button
      onClick={async () => {
        await supabaseBrowser().auth.signOut();
        location.href = "/";
      }}
      className="rounded-full border border-ink/15 bg-white px-5 py-2.5 text-sm font-semibold"
    >
      Sign out
    </button>
  );
}
