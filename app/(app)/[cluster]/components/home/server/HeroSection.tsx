import Link from "@/components/ClusterLink";
import { Button } from "@/components/ui/button";
import HeroClient from "../client/HeroClient";
import { Users, ShieldCheck, MessageCircle } from "lucide-react";
import { getPageCluster } from "@/lib/i18n/request-store";
import { getT } from "@/lib/i18n/t";

/**
 * Hero Section - Server Component
 * Renders SEO-friendly h1 and description, wraps client video component
 */
export default async function HeroSection() {
  // Each cluster can set its own hero text in Strapi; otherwise the UI text.
  const cluster = getPageCluster();
  const t = await getT();
  return (
    <section data-season-accent="hero" className="relative h-[95.5vh] sm:h-[95.5vh] overflow-hidden !w-full">
      <HeroClient>
        {/* Readability scrim: the text stays legible over any video frame */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-black/45 to-black/80" aria-hidden />
        <div className="relative z-10 flex h-full flex-col items-center justify-center px-4 text-center text-white sm:px-6 md:px-8">
          {/* Trustpilot Badge */}
          <Link 
            href="https://www.trustpilot.com/review/zoeholidays.com" 
            target="_blank" 
            rel="noopener noreferrer" 
            className="mb-6 animate-slide-up flex items-center gap-2.5 bg-black/30 hover:bg-black/50 backdrop-blur-md px-4 py-2 rounded-full border border-white/20 transition-all shadow-xl group"
          >
            <div className="flex gap-0.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <div key={star} className="w-5 h-5 bg-[#00B67A] flex items-center justify-center rounded-[2px]">
                  <svg viewBox="0 0 24 24" fill="white" xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5">
                    <path d="M17.227 16.67l2.19 6.742-7.413-5.388 5.223-1.354zM24 9.31h-9.165L12.005.589l-2.84 8.723L0 9.3l7.422 5.397-2.84 8.714 7.422-5.388 4.583-3.326L24 9.311z"/>
                  </svg>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-1.5 text-sm font-medium text-white/90 group-hover:text-white transition-colors">
              <span className="font-bold">4.8/5</span> 
              <span className="text-white/60">|</span> 
              <span>Trustpilot</span>
            </div>
          </Link>

          <h1 className="mb-4 max-w-4xl text-4xl font-bold leading-[1.08] text-white drop-shadow-[0_2px_18px_rgba(0,0,0,0.45)] sm:mb-5 sm:text-5xl md:text-6xl lg:text-7xl">
            {cluster.heroTitle || t("home.heroTitle")}
          </h1>
          <p className="mb-8 max-w-xl px-2 text-base text-white/90 [text-shadow:0_1px_10px_rgba(0,0,0,0.6)] sm:text-lg md:max-w-2xl md:text-xl">
            {cluster.heroSubtitle || t("home.heroSubtitle")}
          </p>

          {/* One clear main action + one secondary */}
          <div className="flex w-full max-w-sm flex-col gap-3 md:w-auto md:max-w-none md:flex-row">
            <Link href="/programs" className="md:w-auto">
              <Button size="lg" data-season-accent="button" className="h-12 w-full px-8 text-base font-semibold shadow-lg md:w-auto">
                {t("home.exploreTrips")}
              </Button>
            </Link>
            <Link href="/contact" className="md:w-auto">
              <Button
                size="lg"
                variant="outline"
                className="h-12 w-full border-white/40 bg-white/10 px-8 text-base font-semibold text-white backdrop-blur-sm hover:bg-white/20 hover:text-white md:w-auto"
              >
                {t("home.sendInquiry")}
              </Button>
            </Link>
          </div>

          {/* Trust row: claims already made on the site (local experts, private tours, 24/7 WhatsApp) */}
          <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-white/85">
            <li className="flex items-center gap-1.5"><Users className="h-4 w-4 text-primary" aria-hidden />{t("home.trustGuides")}</li>
            <li className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-primary" aria-hidden />{t("home.trustGroups")}</li>
            <li className="flex items-center gap-1.5"><MessageCircle className="h-4 w-4 text-primary" aria-hidden />{t("home.trustWhatsapp")}</li>
          </ul>
        </div>
      </HeroClient>
    </section>
  );
}
