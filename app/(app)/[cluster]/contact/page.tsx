import Link from "@/components/ClusterLink";
import { ChevronRight, Mail, MapPin, MessageCircle, Phone, Check } from "lucide-react";
import ContactForm from "./ContactForm";
import BreadcrumbSchema from "@/components/seo/BreadcrumbSchema";
import JsonLd from "@/components/seo/JsonLd";
import { BUSINESS, SITE_URL } from "@/lib/seo-config";
import { setPageCluster } from "@/lib/i18n/request-store";
import { getT } from "@/lib/i18n/t";

const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "201030354067";
const PHONE_DISPLAY = "+20 155 510 0961";

/**
 * Contact = plan a trip. Server-rendered page (heading, contact details,
 * ContactPage structured data); only the form itself runs in the browser.
 */
export default async function ContactPage({ params }: { params: Promise<{ cluster: string }> }) {
  await setPageCluster(params);
  const t = await getT();

  const steps = [
    { title: "Send your inquiry", text: "Dates, group size and the places you want to see. It takes a minute." },
    { title: "Get a tailored plan", text: "A local travel expert replies with an itinerary and a price for your group." },
    { title: "Adjust and confirm", text: "Change anything you like on WhatsApp or email, and confirm when it feels right." },
  ];

  return (
    <>
      <BreadcrumbSchema items={[{ name: "Home", item: "/" }, { name: "Contact", item: "/contact" }]} />
      <JsonLd
        id="contact-schema"
        data={{
          "@context": "https://schema.org",
          "@type": "ContactPage",
          name: "Contact ZoeHoliday",
          url: `${SITE_URL}/contact`,
          mainEntity: {
            "@type": "TravelAgency",
            name: BUSINESS.name,
            url: SITE_URL,
            email: BUSINESS.email,
            telephone: BUSINESS.telephone,
            address: { "@type": "PostalAddress", addressLocality: BUSINESS.locality, addressCountry: BUSINESS.country },
            contactPoint: {
              "@type": "ContactPoint",
              contactType: "customer service",
              telephone: BUSINESS.telephone,
              email: BUSINESS.email,
              availableLanguage: ["English", "Arabic"],
              hoursAvailable: { "@type": "OpeningHoursSpecification", opens: "00:00", closes: "23:59", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] },
            },
          },
        }}
      />

      <div className="mx-auto w-full max-w-7xl px-4 pb-16 pt-6 sm:px-6 md:px-8 md:pb-24">
        <nav aria-label="Breadcrumb" className="mb-6">
          <ol className="flex items-center gap-1 text-xs text-primary/70 sm:text-sm">
            <li><Link href="/" className="text-primary/70 hover:text-primary hover:underline underline-offset-4">Home</Link></li>
            <li aria-hidden><ChevronRight className="h-3.5 w-3.5" /></li>
            <li aria-current="page" className="font-semibold text-primary">Contact</li>
          </ol>
        </nav>

        <header className="mb-10 max-w-3xl">
          <span className="mb-3 inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-primary">
            Contact us
            <span className="h-px w-8 bg-primary/70" aria-hidden />
          </span>
          <h1 data-season-accent="heading" className="text-4xl font-bold leading-tight sm:text-5xl">
            {t("contact.title")}
          </h1>
          <p className="mt-4 !text-lg !leading-relaxed">{t("contact.subtitle")}</p>
          <ul className="mt-6 flex flex-wrap gap-2 text-sm">
            {["No account, no payment to ask", "Reply by email or WhatsApp", "Local Egyptian travel experts"].map((item) => (
              <li key={item} className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-card/50 px-3.5 py-1.5 text-primary">
                <Check className="h-4 w-4" aria-hidden />
                <span className="text-primary">{item}</span>
              </li>
            ))}
          </ul>
        </header>

        <div className="grid grid-cols-1 gap-8 min-[1024px]:grid-cols-[minmax(0,1fr)_380px] min-[1024px]:gap-12">
          {/* The form */}
          <section aria-labelledby="form-title" className="rounded-3xl border border-primary/25 bg-card/60 p-6 shadow-2xl shadow-black/30 sm:p-8">
            <h2 id="form-title" className="mb-2 !text-2xl font-bold sm:!text-3xl">{t("inquiry.title")}</h2>
            <p className="mb-8 !text-primary/80">Tell us where and when. The more you share, the better the first plan we send.</p>
            <ContactForm />
          </section>

          {/* Other ways to reach us + what happens next */}
          <aside className="space-y-6 min-[1024px]:sticky min-[1024px]:top-24 min-[1024px]:self-start">
            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}`}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center gap-4 rounded-3xl border border-[#25D366]/40 bg-[#25D366]/5 p-5 transition-colors hover:bg-[#25D366]/10"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#25D366]/15">
                <MessageCircle className="h-6 w-6 text-[#25D366]" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block font-bold text-primary">Prefer WhatsApp?</span>
                <span className="block text-sm text-primary/80">Chat with us now, 24/7</span>
              </span>
            </a>

            <div className="divide-y divide-primary/15 rounded-3xl border border-primary/20 bg-card/50 px-5">
              <a href={`tel:${BUSINESS.telephone}`} className="flex items-center gap-4 py-4 hover:underline underline-offset-4">
                <Phone className="h-5 w-5 shrink-0 text-primary" aria-hidden />
                <span>
                  <span className="block text-xs font-semibold uppercase tracking-[0.12em] text-primary/70">Phone</span>
                  <span className="block font-semibold text-primary">{PHONE_DISPLAY}</span>
                </span>
              </a>
              <a href={`mailto:${BUSINESS.email}`} className="flex items-center gap-4 py-4 hover:underline underline-offset-4">
                <Mail className="h-5 w-5 shrink-0 text-primary" aria-hidden />
                <span>
                  <span className="block text-xs font-semibold uppercase tracking-[0.12em] text-primary/70">Email</span>
                  <span className="block font-semibold text-primary">{BUSINESS.email}</span>
                </span>
              </a>
              <div className="flex items-center gap-4 py-4">
                <MapPin className="h-5 w-5 shrink-0 text-primary" aria-hidden />
                <span>
                  <span className="block text-xs font-semibold uppercase tracking-[0.12em] text-primary/70">Office</span>
                  <span className="block font-semibold text-primary">{BUSINESS.locality}, Egypt</span>
                </span>
              </div>
            </div>

            <section aria-labelledby="next-title" className="rounded-3xl border border-primary/20 bg-card/40 p-6">
              <h2 id="next-title" className="mb-5 !text-xl font-bold">What happens next</h2>
              <ol className="space-y-5">
                {steps.map((step, i) => (
                  <li key={step.title} className="flex gap-4">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                      {i + 1}
                    </span>
                    <div>
                      <h3 className="!text-base font-bold">{step.title}</h3>
                      <p className="mt-1 !text-sm !leading-relaxed !text-primary/80">{step.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          </aside>
        </div>
      </div>
    </>
  );
}
