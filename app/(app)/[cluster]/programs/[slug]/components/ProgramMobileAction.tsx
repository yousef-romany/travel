"use client";

import { useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useT } from "@/components/ClusterProvider";
import InquirySheet from "@/components/programs/InquirySheet";
import { hasPackagePricing, startingPrice } from "@/lib/package-pricing";
import { dataTypeCardTravel } from "@/type/programs";

const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "201030354067";

interface ProgramMobileActionProps {
  program: dataTypeCardTravel;
}

/**
 * Fixed bottom bar on phones: "From" price, the inquiry sheet and WhatsApp.
 * It is the only thing pinned to the bottom of the screen (no floating
 * buttons on mobile), and appears once the visitor starts scrolling.
 */
export function ProgramMobileAction({ program }: ProgramMobileActionProps) {
  const t = useT();
  const [isVisible, setIsVisible] = useState(false);
  const [inquiryOpen, setInquiryOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setIsVisible(window.scrollY > 120);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!program) return null;
  const from = (hasPackagePricing(program) ? startingPrice(program) : null) ?? Number(program.price);

  return (
    <>
      <div
        className={cn(
          "fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-background/95 px-4 pb-[max(env(safe-area-inset-bottom),12px)] pt-3 backdrop-blur-lg transition-transform duration-300 md:hidden",
          isVisible ? "translate-y-0" : "translate-y-full"
        )}
      >
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs !text-primary/80">{t("program.from")}</p>
            <p className="truncate">
              <span className="text-xl font-bold tabular-nums text-primary">${Number(from).toFixed(0)}</span>
              <span className="text-xs text-primary/80"> / {t("program.perPerson")}</span>
            </p>
          </div>
          <Button data-season-accent="button" onClick={() => setInquiryOpen(true)} className="h-12 flex-[0_0_9rem] text-base font-semibold">
            {t("program.inquireShort")}
          </Button>
          <Button
            aria-label="WhatsApp"
            onClick={() => {
              const message = encodeURIComponent(`Hi! I'm interested in "${program.title}". Can you share more details?`);
              window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${message}`, "_blank");
            }}
            className="h-12 w-12 bg-[#1fa855] px-0 text-white hover:bg-[#1a9049]"
          >
            <MessageCircle className="h-5 w-5" />
          </Button>
        </div>
      </div>
      <InquirySheet program={program} open={inquiryOpen} onOpenChange={setInquiryOpen} />
    </>
  );
}
