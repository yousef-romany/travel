import Image from "next/image";
import Link from "@/components/ClusterLink";
import { ArrowRight, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getT } from "@/lib/i18n/t";

const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "201030354067";
const BG = "https://res.cloudinary.com/dir8ao2mt/image/upload/v1764619947/Pyramids_Egypt_wobalm.jpg";

/** Last call to action before the footer: inquiry or WhatsApp. Title, text and image can be overridden. */
export default async function FinalCtaSection({
  title,
  text,
  image = BG,
}: { title?: string; text?: string; image?: string } = {}) {
  const t = await getT();
  return (
    <section className="!w-full px-4 py-16 sm:px-6 sm:py-20 md:px-8 lg:px-12">
      <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] border border-primary/25 shadow-2xl">
        <Image src={image} alt="" fill sizes="(max-width: 1200px) 100vw, 1150px" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/70 to-black/40" aria-hidden />
        <div className="relative z-10 flex flex-col items-start gap-6 px-6 py-12 text-primary sm:px-12 sm:py-16 md:max-w-2xl">
          <h2 data-season-accent="heading" className="text-3xl font-bold leading-tight text-primary sm:text-4xl md:text-5xl">
            {title || t("home.ctaTitle")}
          </h2>
          <p className="text-base leading-relaxed text-primary sm:text-lg">{text || t("home.ctaText")}</p>
          <div className="flex w-full flex-col gap-3 md:w-auto md:flex-row">
            <Link href="/contact" className="md:w-auto">
              <Button size="lg" data-season-accent="button" className="h-12 w-full gap-2 px-8 text-base font-semibold md:w-auto">
                {t("home.sendInquiry")}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Button>
            </Link>
            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-md border border-primary/40 bg-black/30 px-8 text-base font-semibold text-primary backdrop-blur-sm transition-colors hover:bg-primary/15"
            >
              <MessageCircle className="h-5 w-5 text-[#25D366]" aria-hidden />
              {t("home.whatsappCta")}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
