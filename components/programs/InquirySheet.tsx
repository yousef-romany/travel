"use client";

import { useMemo, useState } from "react";
import { Check, Loader2, MessageCircle, Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import PackagePicker, { ACCOMMODATION_LABEL, PACKAGE_META } from "@/components/programs/PackagePicker";
import ClusterLink from "@/components/ClusterLink";
import { useClusterSlug, useT } from "@/components/ClusterProvider";
import { useGroupTiers } from "@/hooks/useGroupTiers";
import { getTieredPrice } from "@/lib/tiered-pricing";
import {
  availableOptions,
  hasPackagePricing,
  resolvePackagePrice,
  toDateKey,
  type AccommodationType,
  type PackageType,
} from "@/lib/package-pricing";
import { programBookPath } from "@/lib/links";
import { trackWhatsAppBooking } from "@/lib/analytics";
import type { dataTypeCardTravel } from "@/type/programs";

const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "201030354067";

interface InquirySheetProps {
  program: dataTypeCardTravel;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * One-screen trip inquiry: contact details, date, travelers and package with
 * a live price estimate. Saved via /api/inquiry (Strapi emails the team), then
 * WhatsApp is offered for a faster reply. No account, no payment — the full
 * booking page with PayPal stays one link away.
 */
export default function InquirySheet({ program, open, onOpenChange }: InquirySheetProps) {
  const t = useT();
  const cluster = useClusterSlug();
  const { tiers, source } = useGroupTiers(program.group_tiers);
  const packageMode = hasPackagePricing(program);
  const options = availableOptions(program);

  const [form, setForm] = useState({ fullName: "", email: "", phone: "", date: "", message: "" });
  const [travelers, setTravelers] = useState(2);
  const [packageType, setPackageType] = useState<PackageType | null>(options.packages[0] ?? null);
  const [accommodation, setAccommodation] = useState<AccommodationType | null>(options.accommodations[0] ?? null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const estimate = useMemo(() => {
    if (packageMode && packageType && accommodation) {
      return (
        resolvePackagePrice(program, {
          date: form.date || toDateKey(new Date()),
          packageType,
          accommodation,
          numberOfTravelers: travelers,
        })?.total ?? null
      );
    }
    if (packageMode) return null;
    return getTieredPrice(travelers, Number(program.price) || 0, tiers, source).total || null;
  }, [packageMode, packageType, accommodation, program, form.date, travelers, tiers, source]);

  const packageLabel =
    packageMode && packageType && accommodation
      ? `${PACKAGE_META[packageType].label} · ${ACCOMMODATION_LABEL[accommodation]}`
      : null;

  const whatsappText = () =>
    `Hi! I'd like to ask about "${program.title}".` +
    `\n• Travelers: ${travelers}` +
    `\n• Date: ${form.date || t("sheet.flexible")}` +
    (packageLabel ? `\n• Package: ${packageLabel}` : "") +
    (estimate ? `\n• Estimate: $${estimate.toFixed(0)}` : "") +
    (form.fullName ? `\n• Name: ${form.fullName}` : "");

  const openWhatsApp = () => {
    trackWhatsAppBooking(program.title ?? "", program.documentId ?? "", estimate ?? 0);
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(whatsappText())}`, "_blank");
  };

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const honeypot = (e.currentTarget.elements.namedItem("website") as HTMLInputElement | null)?.value || "";
    setSending(true);
    try {
      const res = await fetch("/api/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: form.fullName,
          email: form.email,
          phone: form.phone,
          message: form.message,
          programId: program.documentId,
          programTitle: program.title,
          travelDate: form.date || undefined,
          pricingDate: form.date || undefined,
          numberOfTravelers: travelers,
          packageType: packageMode ? packageType : undefined,
          accommodationOption: packageMode ? accommodation : undefined,
          source: "trip-sheet",
          cluster,
          website: honeypot,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || t("inquiry.error"));
      setSent(true);
      toast.success(t("inquiry.success"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("inquiry.error"));
    } finally {
      setSending(false);
    }
  };

  const close = (next: boolean) => {
    onOpenChange(next);
    if (!next && sent) setSent(false);
  };

  return (
    <Sheet open={open} onOpenChange={close}>
      <SheetContent
        side="bottom"
        className="mx-auto max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border-primary/20 px-5 pb-8 pt-6"
      >
        {sent ? (
          <div className="flex flex-col items-center gap-4 py-6 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-green-500/15">
              <Check className="h-7 w-7 text-green-500" aria-hidden />
            </span>
            <SheetHeader className="text-center sm:text-center">
              <SheetTitle className="text-2xl">{t("sheet.successTitle")}</SheetTitle>
              <SheetDescription className="text-base">
                {t("sheet.successBody")
                  .replace("{name}", form.fullName.split(" ")[0] || "")
                  .replace("{contact}", form.phone || form.email)}
              </SheetDescription>
            </SheetHeader>
            <Button onClick={openWhatsApp} className="w-full bg-[#1fa855] text-white hover:bg-[#1a9049]" size="lg">
              <MessageCircle className="mr-2 h-5 w-5" aria-hidden />
              {t("sheet.continueWhatsapp")}
            </Button>
            <Button variant="ghost" onClick={() => close(false)}>
              {t("sheet.close")}
            </Button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-5">
            <SheetHeader className="text-left">
              <SheetTitle className="text-2xl">{t("sheet.title")}</SheetTitle>
              <SheetDescription>{program.title} · {t("sheet.subtitle")}</SheetDescription>
            </SheetHeader>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="iq-name">{t("inquiry.fullName")} *</Label>
                <Input id="iq-name" required autoComplete="name" value={form.fullName} onChange={set("fullName")} className="h-11" />
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="iq-phone">{t("inquiry.phone")} / WhatsApp *</Label>
                  <Input id="iq-phone" required type="tel" autoComplete="tel" value={form.phone} onChange={set("phone")} className="h-11" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="iq-email">{t("inquiry.email")} *</Label>
                  <Input id="iq-email" required type="email" autoComplete="email" value={form.email} onChange={set("email")} className="h-11" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="iq-date">{t("inquiry.travelDate")}</Label>
                  <Input
                    id="iq-date"
                    type="date"
                    min={toDateKey(new Date()) ?? undefined}
                    value={form.date}
                    onChange={set("date")}
                    className="h-11"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label id="iq-travelers-label">{t("inquiry.travelers")}</Label>
                  <div className="flex h-11 items-center justify-between rounded-md border border-input px-1" role="group" aria-labelledby="iq-travelers-label">
                    <Button type="button" variant="ghost" size="icon" className="h-9 w-9" aria-label="−" onClick={() => setTravelers((n) => Math.max(1, n - 1))}>
                      <Minus className="h-4 w-4" />
                    </Button>
                    <span className="min-w-6 text-center font-semibold tabular-nums" aria-live="polite">{travelers}</span>
                    <Button type="button" variant="ghost" size="icon" className="h-9 w-9" aria-label="+" onClick={() => setTravelers((n) => Math.min(50, n + 1))}>
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            {packageMode && (
              <PackagePicker
                program={program}
                packageType={packageType}
                accommodation={accommodation}
                onPackageChange={setPackageType}
                onAccommodationChange={setAccommodation}
              />
            )}

            <div className="space-y-1.5">
              <Label htmlFor="iq-message">{t("inquiry.message")}</Label>
              <Textarea id="iq-message" rows={2} value={form.message} onChange={set("message")} className="resize-none" />
            </div>

            {/* Spam trap: hidden from people */}
            <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

            {estimate !== null && (
              <div className="flex items-end justify-between rounded-xl border border-primary/20 bg-primary/5 px-4 py-3">
                <div>
                  <p className="text-sm font-medium">{t("sheet.estimate")}</p>
                  <p className="text-xs text-muted-foreground">{t("sheet.estimateNote")}</p>
                </div>
                <p className="text-2xl font-bold tabular-nums text-primary">${estimate.toFixed(0)}</p>
              </div>
            )}

            <div className="space-y-2">
              <Button type="submit" size="lg" className="h-12 w-full text-base font-semibold" disabled={sending}>
                {sending ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" aria-hidden />
                    {t("inquiry.sending")}
                  </>
                ) : (
                  t("inquiry.send")
                )}
              </Button>
              <Button type="button" variant="outline" size="lg" className="h-12 w-full border-[#1fa855]/40 text-[#1fa855] hover:bg-[#1fa855]/10" onClick={openWhatsApp}>
                <MessageCircle className="mr-2 h-5 w-5" aria-hidden />
                {t("sheet.whatsapp")}
              </Button>
              <p className="pt-1 text-center text-sm">
                <ClusterLink href={programBookPath(program)} className="text-muted-foreground underline-offset-4 hover:text-primary hover:underline">
                  {t("sheet.payNow")}
                </ClusterLink>
              </p>
            </div>
          </form>
        )}
      </SheetContent>
    </Sheet>
  );
}
