import Link from "next/link";
import CtaLink from "@/components/CtaLink";
import WaitlistForm from "@/components/WaitlistForm";
import ChatMockup from "@/components/ChatMockup";
import Logo from "@/components/Logo";
import { faqs } from "@/lib/faq";

const steps = [
  { t: "Set up once", d: "Add your business name, logo, UPI ID and the fields you need, like Student name or Event date." },
  { t: "Send a voice note or text", d: "“Sharma ko March ke 8 sessions ka bill, 500 per session.” English, Hindi or Hinglish." },
  { t: "It fills in the invoice", d: "Customer, items and amounts are picked out for you. Anything unclear is highlighted so you can fix it." },
  { t: "Share the PDF", d: "A branded PDF with a UPI QR for the exact amount, ready to send on WhatsApp." },
];

const plans = [
  { name: "Free", price: "₹0", per: "", desc: "5 invoices every month. Voice or text, your logo and UPI QR.", best: false },
  { name: "Pack", price: "₹49", per: "once", desc: "15 invoices that never expire. Good for a few invoices a month.", best: false },
  { name: "Pro", price: "₹99", per: "/ 30 days", desc: "Unlimited invoices. For tutors and shops billing every month.", best: false },
  { name: "Pro yearly", price: "₹799", per: "/ year", desc: "Unlimited invoices for 12 months. About 2 months free.", best: true },
];

const who = ["Tutors", "Photographers", "Freelancers", "Small shops"];


const jsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Dynex",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    description: "Turn a voice note or text in English, Hindi or Hinglish into a branded PDF invoice with a UPI QR.",
    offers: [
      { "@type": "Offer", name: "Free", price: "0", priceCurrency: "INR", description: "5 invoices every month" },
      { "@type": "Offer", name: "Invoice pack", price: "49", priceCurrency: "INR", description: "15 invoices that never expire" },
      { "@type": "Offer", name: "Pro monthly", price: "99", priceCurrency: "INR", description: "Unlimited invoices for 30 days" },
      { "@type": "Offer", name: "Pro yearly", price: "799", priceCurrency: "INR", description: "Unlimited invoices for 365 days" },
    ],
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  },
];

export default function Home() {
  const contact = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
        <Logo className="text-lg" />
        <Link href="/login" className="rounded-full px-4 py-2 text-sm font-semibold text-ink hover:bg-ink/5">
          Sign in
        </Link>
      </header>

      <main>
        <section className="mx-auto grid max-w-5xl items-center gap-12 px-5 pb-16 pt-6 md:grid-cols-2 md:pt-14">
          <div>
            <ul className="flex flex-wrap gap-2" aria-label="Made for">
              {who.map((w) => (
                <li key={w} className="rounded-full border border-ink/10 bg-white px-3 py-1 text-xs font-medium text-ink/70">
                  {w}
                </li>
              ))}
            </ul>
            <h1 className="mt-5 text-[2.5rem] font-extrabold leading-[1.05] tracking-tight md:text-6xl">
              Send a voice note. Get a <span className="text-brand">PDF invoice</span> in seconds.
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-ink/70">
              For freelancers, tutors, photographers and small shops in India. Speak in English, Hindi or Hinglish.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <CtaLink
                href="/login"
                className="rounded-full bg-ink px-7 py-4 text-base font-semibold text-white shadow-lg shadow-ink/20 transition hover:bg-ink/90 active:scale-[0.98]"
              >
                Start free
              </CtaLink>
              <a href="#updates" className="px-2 py-4 font-semibold text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink">
                Get updates
              </a>
            </div>
            <p className="mt-4 text-sm text-ink/60">5 free invoices every month. No card needed.</p>
          </div>
          <ChatMockup />
        </section>

        <section id="how" className="scroll-mt-6 bg-white py-16">
          <div className="mx-auto max-w-5xl px-5">
            <h2 className="text-3xl font-extrabold tracking-tight">How it works</h2>
            <p className="mt-2 text-ink/70">From “bill bana do” to a sent invoice, without typing a form.</p>
            <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((s, i) => (
                <li key={s.t} className="rounded-2xl border border-ink/10 bg-cream p-5">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-brand text-sm font-bold text-white">{i + 1}</span>
                  <h3 className="mt-4 font-bold">{s.t}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink/70">{s.d}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="pricing" className="py-16">
          <div className="mx-auto max-w-5xl px-5">
            <h2 className="text-3xl font-extrabold tracking-tight">Pricing</h2>
            <p className="mt-2 text-ink/70">Start free. Pay only when you need more. No auto-renewal.</p>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {plans.map((p) => (
                <li key={p.name} className={`flex flex-col rounded-3xl p-6 ${p.best ? "bg-ink text-white shadow-xl shadow-ink/20" : "bg-white shadow-sm ring-1 ring-ink/5"}`}>
                  <p className={`text-sm font-semibold uppercase tracking-wider ${p.best ? "text-saffron" : "text-brand"}`}>{p.name}</p>
                  <p className="mt-3"><span className="text-3xl font-extrabold">{p.price}</span><span className={p.best ? "text-white/60" : "text-ink/55"}> {p.per}</span></p>
                  <p className={`mt-2 text-sm leading-relaxed ${p.best ? "text-white/75" : "text-ink/65"}`}>{p.desc}</p>
                  {p.best && <p className="mt-3 w-fit rounded-full bg-saffron px-2.5 py-0.5 text-xs font-bold text-ink">Best value</p>}
                </li>
              ))}
            </ul>
            <p className="mt-5 text-sm text-ink/60">Free invoices carry a small &quot;Made with Dynex&quot; line at the bottom. Paid invoices don&apos;t.</p>
            <CtaLink href="/login" className="mt-6 inline-block rounded-full bg-ink px-7 py-4 font-semibold text-white shadow-lg shadow-ink/20 transition hover:bg-ink/90 active:scale-[0.98]">
              Start free
            </CtaLink>
          </div>
        </section>

        <section id="updates" className="scroll-mt-6 border-y border-ink/5 bg-brand/5 py-16">
          <div className="mx-auto max-w-5xl px-5">
            <h2 className="text-3xl font-extrabold tracking-tight">Get updates on GST invoices and new features</h2>
            <p className="mt-2 max-w-xl text-ink/70">One email when something new is ready. No spam.</p>
            <WaitlistForm contact={contact} />
          </div>
        </section>

        <section className="bg-white py-16">
          <div className="mx-auto max-w-3xl px-5">
            <h2 className="text-3xl font-extrabold tracking-tight">Questions</h2>
            <div className="mt-8 divide-y divide-ink/10 border-y border-ink/10">
              {faqs.map((f) => (
                <details key={f.q} className="group py-5">
                  <summary className="flex cursor-pointer items-center justify-between gap-4 text-lg font-semibold">
                    {f.q}
                    <span aria-hidden className="faq-plus text-2xl font-light text-brand transition-transform">+</span>
                  </summary>
                  <p className="mt-3 leading-relaxed text-ink/70">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="mx-auto max-w-5xl px-5 py-10 text-sm text-ink/60">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Logo />
          {contact && <a href={`mailto:${contact}`} className="hover:text-ink">{contact}</a>}
        </div>
        <nav aria-label="Policies" className="mt-5 flex flex-wrap gap-x-5 gap-y-2">
          <Link href="/contact" className="hover:text-ink">Contact</Link>
          <Link href="/terms" className="hover:text-ink">Terms</Link>
          <Link href="/refunds" className="hover:text-ink">Refunds &amp; Cancellation</Link>
          <Link href="/shipping" className="hover:text-ink">Shipping &amp; Delivery</Link>
          <Link href="/privacy" className="hover:text-ink">Privacy</Link>
        </nav>
        <p className="mt-6 max-w-xl leading-relaxed">
          Dynex turns a voice note or a quick text into a branded PDF invoice with a UPI QR, for freelancers, tutors,
          photographers and small shops in India.
        </p>
        <p className="mt-2">© {new Date().getFullYear()} Dynex · Atrikumar Dadhaniya, Vadodara</p>
      </footer>
    </>
  );
}
