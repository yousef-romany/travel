import Link from "@/components/ClusterLink";
import { Compass, Send, MessageCircle, ShieldCheck, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getT } from "@/lib/i18n/t";
import SectionHeading from "@/components/sections/SectionHeading";

const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "201030354067";

/**
 * How it works: the inquiry-based way of booking, in four honest steps.
 * Replaces the old "Why choose us" grid (which promised features the site
 * does not have) and explains what happens after "Send an inquiry".
 */
export default async function HowItWorksSection() {
  const t = await getT();
  const steps = [
    { icon: Compass, title: t("home.step1Title"), text: t("home.step1Text") },
    { icon: Send, title: t("home.step2Title"), text: t("home.step2Text") },
    { icon: MessageCircle, title: t("home.step3Title"), text: t("home.step3Text") },
    { icon: ShieldCheck, title: t("home.step4Title"), text: t("home.step4Text") },
  ];

  return (
    <section id="how-it-works" className="relative !w-full overflow-hidden px-4 py-16 sm:px-6 sm:py-24 md:px-8 lg:px-12">
      <div className="mx-auto max-w-7xl">
        <SectionHeading eyebrow={t("home.howEyebrow")} title={t("home.howTitle")} subtitle={t("home.howSubtitle")} />

        <ol className="relative grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-5 lg:grid-cols-4 lg:gap-6">
          {/* The thin gold line that joins the steps on wide screens */}
          <span className="pointer-events-none absolute left-[12%] right-[12%] top-[2.1rem] hidden h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent lg:block" aria-hidden />
          {steps.map(({ icon: Icon, title, text }, i) => (
            <li
              key={i}
              className="relative flex gap-4 rounded-3xl border border-border/60 bg-card/60 p-5 backdrop-blur-sm transition-colors hover:border-primary/40 md:flex-col md:gap-0 md:p-7"
            >
              <div className="flex shrink-0 items-center gap-4 self-start md:mb-5">
                <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_0_0_6px_hsl(var(--background))]">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <span className="hidden text-3xl font-bold tabular-nums text-primary/30 [font-family:var(--font-display),serif] md:inline" aria-hidden>
                  {String(i + 1).padStart(2, "0")}
                </span>
              </div>
              <div>
                <h3 className="mb-1 text-lg font-bold text-foreground md:mb-2 md:text-xl">
                  <span className="mr-1.5 text-primary md:hidden">{i + 1}.</span>
                  {title}
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{text}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:mt-12 md:flex-row">
          <Link href="/contact" className="w-full max-w-xs md:w-auto">
            <Button size="lg" data-season-accent="button" className="h-12 w-full gap-2 px-8 text-base font-semibold md:w-auto">
              {t("home.sendInquiry")}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Button>
          </Link>
          <a
            href={`https://wa.me/${WHATSAPP_NUMBER}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-12 w-full max-w-xs items-center justify-center gap-2 rounded-md border border-[#25D366]/50 px-8 text-base font-semibold text-primary transition-colors hover:bg-[#25D366]/10 md:w-auto"
          >
            <MessageCircle className="h-5 w-5 text-[#25D366]" aria-hidden />
            {t("home.whatsappCta")}
          </a>
        </div>
      </div>
    </section>
  );
}
