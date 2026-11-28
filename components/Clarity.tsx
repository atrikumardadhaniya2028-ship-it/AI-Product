"use client";
import Script from "next/script";

const ID = process.env.NEXT_PUBLIC_CLARITY_ID;

declare global {
  interface Window { clarity?: (...args: unknown[]) => void }
}

/** Send a Clarity custom event. Does nothing where Clarity isn't loaded (it's only on public pages). */
export function track(event: "cta_click" | "waitlist_submit" | "signup_complete" | "first_invoice") {
  if (typeof window.clarity === "function") window.clarity("event", event);
}

/** Microsoft Clarity, on public pages only (never inside the app, where invoice data is shown). */
export default function Clarity() {
  if (!ID) return null;
  // Not id="clarity": an element id becomes window.clarity and stops the real function being installed.
  return (
    <Script id="ms-clarity-init" strategy="afterInteractive">
      {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script",${JSON.stringify(ID)});`}
    </Script>
  );
}
