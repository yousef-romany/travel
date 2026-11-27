"use client";

import { useState } from "react";
import { Star, MessageCircle, Check } from "lucide-react";
import { hasPackagePricing, startingPrice } from "@/lib/package-pricing";
import { Button } from "@/components/ui/button";
import { ShareButtonCompact } from "@/components/social/ShareButtons";
import { generateProgramShareText, generateTravelHashtags } from "@/lib/social-sharing";
import { trackBookingClick } from "@/lib/analytics";
import InquirySheet from "@/components/programs/InquirySheet";
import { dataTypeCardTravel } from "@/type/programs";

const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "201030354067";

export interface BookingLabels {
  from: string;
  perPerson: string;
  inquireBook: string;
  whatsapp: string;
  priceNote: string;
  reassure: string[];
}

/**
 * The buy box: price first, one clear main action (inquiry, no payment), a
 * WhatsApp alternative, and the reasons it is safe to ask now.
 */
export function ProgramBookingCard({ program, labels }: { program: dataTypeCardTravel; labels: BookingLabels }) {
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const packaged = hasPackagePricing(program);
  const price = packaged ? startingPrice(program) ?? Number(program.price) : Number(program.price);
  const rating = Number(program.rating) || 0;

  const openInquiry = () => {
    if (program?.title && program?.documentId && program?.price) {
      trackBookingClick(program.title, program.documentId, Number(program.price));
    }
    setInquiryOpen(true);
  };

  const openWhatsapp = () => {
    const message = encodeURIComponent(`Hi! I'm interested in the "${program.title}" trip. Can you send me more details?`);
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${message}`, "_blank");
  };

  return (
    <div className="overflow-hidden rounded-3xl border border-primary/30 bg-card shadow-2xl shadow-black/40">
      <div className="bg-primary/10 px-6 py-5 sm:px-7">
        <div className="flex items-end justify-between gap-3">
          <div>
            <span className="block text-xs font-semibold uppercase tracking-[0.18em] text-primary/80">{labels.from}</span>
            <div className="mt-0.5 flex items-baseline gap-1.5">
              <span className="text-4xl font-bold tabular-nums text-primary">${price.toLocaleString("en-US")}</span>
              <span className="text-sm text-primary/80">/ {labels.perPerson}</span>
            </div>
          </div>
          {rating > 0 && (
            <span className="mb-1 inline-flex items-center gap-1 text-sm font-semibold text-primary">
              <Star className="h-4 w-4 fill-primary" aria-hidden />
              {rating.toFixed(1)}
            </span>
          )}
        </div>
        {packaged && <p className="mt-2 !text-xs !leading-snug !text-primary/80">{labels.priceNote}</p>}
      </div>

      <div className="space-y-3 px-6 py-6 sm:px-7">
        <Button size="lg" data-season-accent="button" className="h-14 w-full text-lg font-bold" onClick={openInquiry}>
          {labels.inquireBook}
        </Button>
        <Button
          size="lg"
          variant="outline"
          className="h-12 w-full border-[#25D366]/50 bg-transparent text-base font-semibold text-primary hover:bg-[#25D366]/10 hover:text-primary"
          onClick={openWhatsapp}
        >
          <MessageCircle className="mr-2 h-5 w-5 text-[#25D366]" aria-hidden="true" />
          {labels.whatsapp}
        </Button>

        <ul className="space-y-2.5 pt-3">
          {labels.reassure.map((line) => (
            <li key={line} className="flex items-start gap-2.5 text-sm text-primary">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
              <span className="text-primary">{line}</span>
            </li>
          ))}
        </ul>

        <div className="flex justify-center border-t border-primary/15 pt-3 [&_button]:text-primary">
          <ShareButtonCompact
            shareOptions={{
              title: program.title || "Egypt trip",
              text: generateProgramShareText(program.title || "Egypt trip", Number(program.price), rating),
              url: typeof window !== "undefined" ? window.location.href : "",
              hashtags: generateTravelHashtags(program.Location),
              via: "ZoeHolidays",
            }}
            shareConfig={{
              contentType: "program",
              contentId: program.documentId || "",
              contentTitle: program.title || "Egypt trip",
            }}
          />
        </div>
      </div>

      <InquirySheet program={program} open={inquiryOpen} onOpenChange={setInquiryOpen} />
    </div>
  );
}
