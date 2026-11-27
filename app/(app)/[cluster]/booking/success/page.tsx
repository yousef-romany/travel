"use client";
import { useT } from "@/components/ClusterProvider";

import { useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "@/components/ClusterLink";
import confetti from "canvas-confetti";
import { Check, Mail, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "201030354067";

/**
 * Shown after a successful PayPal booking. The site has no accounts, so it
 * does not load the booking: it confirms the payment and shows the reference.
 * The full details are in the confirmation email Strapi sends.
 */
function BookingSuccessContent() {
  const searchParams = useSearchParams();
  const reference = searchParams.get("bookingId");
  const t = useT();

  useEffect(() => {
    confetti({ particleCount: 120, spread: 70, origin: { y: 0.6 } });
  }, []);

  const whatsappText = `Hi, I just booked a trip and paid with PayPal.${reference ? ` Booking reference: ${reference}` : ""}`;

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16">
      <Card className="w-full max-w-lg text-center shadow-xl border-primary/20">
        <CardHeader>
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-500/10">
            <Check className="h-8 w-8 text-green-600" aria-hidden="true" />
          </div>
          <CardTitle className="text-2xl md:text-3xl">{t("success.title")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-muted-foreground">
          <p>{t("success.text")}</p>
          <p className="flex items-center justify-center gap-2 text-sm">
            <Mail className="h-4 w-4" aria-hidden="true" />
            {t("success.email")}
          </p>
          {reference && (
            <div className="rounded-lg bg-muted p-4">
              <p className="text-xs font-semibold uppercase tracking-wide">{t("success.reference")}</p>
              <p className="mt-1 break-all font-mono text-sm font-bold text-foreground select-all">{reference}</p>
              <p className="mt-1 text-xs">{t("success.keepReference")}</p>
            </div>
          )}
        </CardContent>
        <CardFooter className="flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button asChild>
            <Link href="/programs">{t("success.exploreMore")}</Link>
          </Button>
          <Button asChild variant="outline">
            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(whatsappText)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle className="mr-2 h-4 w-4" aria-hidden="true" />
              {t("success.whatsapp")}
            </a>
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

export default function BookingSuccessPage() {
  return (
    <Suspense fallback={null}>
      <BookingSuccessContent />
    </Suspense>
  );
}
