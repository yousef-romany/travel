import Link from "@/components/ClusterLink";
import { Plus, MessageCircleQuestion } from "lucide-react";
import { getT } from "@/lib/i18n/t";
import SectionHeading from "@/components/sections/SectionHeading";

export interface HomeFaq {
  question: string;
  answer: string;
}

/**
 * "Good to know": the travel FAQs that the page already sends to Google as
 * FAQ structured data, now visible to visitors too (native <details>, no JS).
 * Replaces the old "Plan your trip" tabs, which repeated the same facts.
 */
export default async function FaqSection({ faqs }: { faqs: HomeFaq[] }) {
  const t = await getT();
  return (
    <section id="plan-your-trip" className="!w-full bg-secondary/30 px-4 py-16 sm:px-6 sm:py-24 md:px-8 lg:px-12">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHeading
            align="left"
            eyebrow={t("home.faqEyebrow")}
            title={t("home.faqTitle")}
            subtitle={t("home.faqSubtitle")}
            className="!mb-6"
          />
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 font-semibold text-primary underline-offset-4 hover:underline"
          >
            <MessageCircleQuestion className="h-5 w-5" aria-hidden />
            {t("home.faqAsk")}
          </Link>
        </div>

        <div className="divide-y divide-border/70 rounded-3xl border border-border/60 bg-card/70 px-5 sm:px-8">
          {faqs.map((faq, i) => (
            <details key={faq.question} className="group py-5" open={i === 0}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left text-base font-semibold text-foreground sm:text-lg [&::-webkit-details-marker]:hidden">
                {faq.question}
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-primary/30 text-primary transition-transform duration-300 group-open:rotate-45">
                  <Plus className="h-4 w-4" aria-hidden />
                </span>
              </summary>
              <p className="mt-3 pr-10 text-sm leading-relaxed text-muted-foreground sm:text-base">{faq.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
