# Dynex

Voice note or text → branded PDF invoice with a UPI QR, for Indian freelancers, tutors, photographers and small shops.
Speak in English, Hindi or Hinglish; Dynex picks out the customer, items and amounts, you check the draft, and share the PDF on WhatsApp.

Live (until the custom domain is connected): https://ai-productapp.vercel.app

## How it works

| Part | What it does |
|---|---|
| `/` | Landing page, waitlist, pricing, FAQ (server-rendered, Clarity on public pages only) |
| `/login` | Google sign-in (Supabase Auth) |
| `/onboarding` | 6 steps: old-invoice shortcut, business, payment (UPI ID / UPI QR / bank), brand, fields, preview |
| `/app` | Mic + text box → draft → **Create invoice**. Shows plan status and the plans card |
| `/invoices`, `/invoices/[id]` | List with paid toggle; invoice preview, Share PDF, Download, Mark paid, Edit |
| `/settings` | The onboarding steps on one page |

Server routes (Claude, Groq and Razorpay are only called from here):

| Route | Purpose |
|---|---|
| `/api/onboarding/parse` | Old invoice photo/PDF → business details (`claude-sonnet-5-5`, strict tool use) |
| `/api/transcribe` | Voice note → text (Groq `whisper-large-v3`, romanized Hinglish prompt) |
| `/api/extract` | Text → invoice draft (`claude-haiku-5-5`, tool schema built from the user's own fields) |
| `/api/invoices` | `POST` create (plan check, atomic number), `GET` plan status |
| `/api/invoices/[id]` | Edit (keeps the number) or mark paid/unpaid |
| `/api/pay` | `POST` creates a Razorpay Payment Link; `GET` is the return from checkout and confirms the payment with Razorpay |
| `/api/webhooks/razorpay` | Backup confirmation: verifies the signature, applies the purchase once |
| `/api/waitlist` | Waitlist signup (service role, honeypot, duplicates count as success) |
| `/api/health` | `{ ok: true }` |

Rules the code keeps: the model never computes totals (code does); missing values come back empty and are highlighted, never invented; plan checks run **before** any Claude or Whisper call; transcribe, extract and parse are limited to 10 calls/min/user (stored in `api_calls`); all dates in Asia/Kolkata; amounts as ₹1,50,000.00.

The PDF is made in the browser with `@react-pdf/renderer` (Noto Sans + Noto Sans Devanagari in `public/fonts`). On-screen previews use the same layout in HTML, because mobile browsers can't show PDFs inline.

## Plans

| Plan | Price | Notes |
|---|---|---|
| Free | ₹0 | `FREE_INVOICE_LIMIT` invoices per calendar month (India time), with a small "Made with Dynex" line |
| Pack | ₹49 | 15 invoice credits, never expire, no footer line |
| Pro | ₹99 | Unlimited for 30 days |
| Pro yearly | ₹799 | Unlimited for 365 days |

Order of use: Pro → this month's free invoices → pack credits. Payments are one-time Razorpay Payment Links (no auto-renewal). A purchase is applied when the buyer returns from checkout **or** when the webhook arrives, whichever comes first, and only once (keyed on the payment link id in `payments`). Prices live in `lib/quota.ts` (`PLANS`), the upgrade card and the landing page.

## Setup from scratch

1. **Install and run**

   ```bash
   npm install
   cp .env.example .env.local   # fill in values
   npm run dev
   ```

   Voice needs HTTPS, so test the mic on the deployed URL, not on a LAN IP.

2. **Supabase.** New project (region Mumbai). SQL Editor → paste all of `supabase/schema.sql` → Run. It is safe to re-run after every update; it creates tables, RLS, the sign-up trigger, the server-only functions (`next_invoice_number`, `extend_pro`, `add_credits`, `use_credit`) and the public `logos` bucket.

3. **Google sign-in.** Google Cloud → OAuth consent screen (app name Dynex) → Credentials → OAuth client (Web). JavaScript origin: your site URL. Redirect URI: the callback URL shown in Supabase → Authentication → Providers → Google. Paste the client ID/secret into Supabase. Supabase → Authentication → URL Configuration: Site URL = your site, Redirect URLs = `https://<your-site>/**`.

4. **Razorpay.** API Keys → generate key. Webhooks → add `https://<your-site>/api/webhooks/razorpay`, a secret you make up, event `payment_link.paid` only. Test mode and live mode have **separate** keys and webhooks.

5. **Vercel.** Import the repo, add the variables below (Production and Preview), deploy. Redeploy after changing any variable.

### Environment variables

| Name | Type in Vercel | Where it comes from |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Config | Your site, e.g. `https://dynex.in` (no trailing slash) |
| `NEXT_PUBLIC_SUPABASE_URL` | Config | Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Config | Same page (anon / publishable) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Secret** | Same page (service_role / secret). Server only |
| `ANTHROPIC_API_KEY` | **Secret** | console.anthropic.com → API Keys |
| `GROQ_API_KEY` | **Secret** | console.groq.com → API Keys |
| `RAZORPAY_KEY_ID` | **Secret** | Razorpay → API Keys (`rzp_test_…` or `rzp_live_…`) |
| `RAZORPAY_KEY_SECRET` | **Secret** | Same, shown once |
| `RAZORPAY_WEBHOOK_SECRET` | **Secret** | The secret you typed when creating the webhook |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Config | Your support email (footer, privacy page, error messages) |
| `NEXT_PUBLIC_CLARITY_ID` | Config | clarity.microsoft.com project ID. Empty = Clarity off |
| `NEXT_PUBLIC_GSC_TOKEN` | Config | Only for Search Console's URL-prefix/meta-tag method. Empty = no tag |
| `FREE_INVOICE_LIMIT` | Config | Free invoices per month (default 5) |

Never put secrets in a `NEXT_PUBLIC_` variable: those are visible in the browser.

## Search Console

Preferred: a **Domain property** verified with a DNS TXT record (covers `www`, `http` and every subdomain, no code needed). Search Console → Add property → Domain → copy the `google-site-verification=…` TXT value → add it as a TXT record on `@` at your DNS provider → Verify (DNS can take minutes to hours).

Alternative: **URL-prefix property** with the HTML tag method. Copy only the `content` value of the meta tag into `NEXT_PUBLIC_GSC_TOKEN`, redeploy, then Verify.

Either way: Sitemaps → submit `sitemap.xml`, then URL Inspection → your home page → Request indexing.

## Launch checklist (in this order)

- [ ] **a. Domain.** Vercel → Project → Settings → Domains → add your domain (and `www`). At your registrar add the records Vercel shows (usually an `A` record for the apex and a `CNAME` for `www`). Wait for "Valid configuration". Set `NEXT_PUBLIC_SITE_URL=https://<domain>` and redeploy.
- [ ] **b. Auth for the new domain.** Supabase → Authentication → URL Configuration: Site URL = `https://<domain>`, add `https://<domain>/**` to Redirect URLs (keep the vercel.app one until you're done testing). Google Cloud → OAuth client → add `https://<domain>` to Authorized JavaScript origins. Sign out and sign in again on the new domain.
- [ ] **c. Clarity.** clarity.microsoft.com → New project → site URL = your domain → copy the project ID → `NEXT_PUBLIC_CLARITY_ID` → redeploy. Open the home page on your phone and confirm a live session appears in Clarity within about 2 minutes. Recommended: Clarity → Settings → Masking → **Strict**.
- [ ] **d. Search Console.** Domain property via DNS TXT (above), or URL-prefix with `NEXT_PUBLIC_GSC_TOKEN`. Verify, submit `/sitemap.xml`, request indexing for `/`.
- [ ] **e. Waitlist test.** Open `https://<domain>/?utm_source=test&utm_medium=manual`, join the list. Supabase → `waitlist`: the row has `test` / `manual`. Submit the same email again: success, no second row. In the browser console run `document.getElementById("wl-company").value = "x"`, submit a new email: success shown, nothing inserted. Delete the test rows.
- [ ] **f. Full phone test.** New Google account → onboard with a real old invoice photo and your UPI QR → create an invoice by voice → Share PDF to WhatsApp → scan the QR with another phone: the UPI app opens with your UPI ID and the exact amount (don't pay).
- [ ] **g. Razorpay live.** Switch the dashboard to Live → generate live keys → add a live webhook `https://<domain>/api/webhooks/razorpay` (new secret, event `payment_link.paid`) → replace the three `RAZORPAY_*` values in Vercel → redeploy. Buy the ₹49 pack with your own UPI, confirm 15 credits, then refund it in Razorpay (Transactions → Payments → Refund) and reset your `invoice_credits` in Supabase. Make sure `FREE_INVOICE_LIMIT` is `5`.
- [ ] **h. Lighthouse.** Chrome DevTools → Lighthouse → Mobile → home page. Fix anything under 90. (Last run in development: Performance 99, Accessibility 100, Best Practices 96, SEO 100.)

## Changing the name later

The name appears in `components/Logo.tsx`, `app/layout.tsx` (title, site name), `app/manifest.ts`, `app/(marketing)/page.tsx` (JSON-LD, footer, pricing note), `app/(marketing)/privacy/page.tsx`, `app/login/page.tsx`, `app/(app)/layout.tsx`, `components/ChatMockup.tsx`, `components/InvoicePdf.tsx` (PDF creator), `components/UpgradeCard.tsx`, `lib/money.ts` (`badgeText`), `lib/quota.ts` (comments), `app/api/pay/route.ts` (payment description), `public/og.png` and the Google OAuth consent screen. Search the repo for the current name to catch them all.

## Not in v1

GST calculation (never call invoices "Tax Invoice" or "GST-ready" until it exists), auto-renewing subscriptions, a service worker / offline mode, and Clarity inside the app (so `signup_complete` and `first_invoice` don't record yet).
