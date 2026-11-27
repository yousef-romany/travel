import { Service } from "@/type/programs";
import { sanitizeHTML } from "@/lib/sanitize";
import { programPath } from "@/lib/links";

import { useState, useEffect } from "react";
import { useClusterRouter, useClusterSlug, useT } from "@/components/ClusterProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Loader2,
  ChevronDownIcon,
  Calendar as CalendarIcon,
  MapPin,
  Clock,
  Users,
  DollarSign,
  Check,
  ArrowLeft,
  CreditCard,
  Handshake,
} from "lucide-react";
import { format } from "date-fns";
import { verifyBookingPayment } from "@/fetch/bookings";
import { downloadInvoicePDF } from "@/lib/pdf-generator";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import Image from "next/image";
import { getImageUrl } from "@/lib/utils";
import Link from "@/components/ClusterLink";
import { trackWhatsAppBooking } from "@/lib/analytics";
import { fetchProgramAvailability } from "@/fetch/availability";
import { PromoCodeInput } from "@/components/booking/PromoCodeInput";
import { PromoCode } from "@/fetch/promo-codes";
import PayPalPayment from "@/components/booking/PayPalPayment";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";
import { getTieredPrice, type GroupTier } from "@/lib/tiered-pricing";
import { useGroupTiers } from "@/hooks/useGroupTiers";
import {
  availableOptions,
  hasPackagePricing,
  isAccommodationType,
  isPackageType,
  resolvePackagePrice,
  toDateKey,
  type AccommodationType,
  type PackageRate,
  type PackageType,
  type PricingSeason,
} from "@/lib/package-pricing";
import PackagePicker, { ACCOMMODATION_LABEL, PACKAGE_META } from "@/components/programs/PackagePicker";
import { buildQuote } from "@/lib/booking-quote";
import { validateBookingPrice } from "@/fetch/bookings";


interface BookingPageContentProps {
  program: {
    documentId: string;
    slug?: string;
    title: string;
    price: number;
    duration: number;
    tripType?: "single-day" | "multi-day";
    startTime?: string;
    endTime?: string;
    meetingPoint?: string;
    departureLocation?: string;
    returnLocation?: string;
    Location?: string;
    images?: any[];
    services?: Service[];
    group_tiers?: GroupTier[];
    package_rates?: PackageRate[] | null;
    seasonal_prices?: PricingSeason[] | null;
  };
}

interface BookingFormData {
  fullName: string;
  email: string;
  phone: string;
  numberOfTravelers: number;
  travelDate: Date | undefined;
  specialRequests: string;
}

const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "201030354067";

export default function BookingPageContent({ program }: BookingPageContentProps) {
  const router = useClusterRouter();
  const clusterSlug = useClusterSlug();
  const t = useT();
  const [isSendingInquiry, setIsSendingInquiry] = useState(false);
  const [inquirySent, setInquirySent] = useState(false);
  const queryClient = useQueryClient();
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  // Map of date string (YYYY-MM-DD) to availability data (spots + status)
  const [availabilityMap, setAvailabilityMap] = useState<Record<string, { spots: number; status: string }>>({});
  const [, setIsLoadingAvailability] = useState(true);
  const [appliedPromo, setAppliedPromo] = useState<{
    code: PromoCode;
    discountAmount: number;
    finalPrice: number;
  } | null>(null);
  const [paymentStep, setPaymentStep] = useState<"details" | "payment" | "error">("details");
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [paymentRef, setPaymentRef] = useState<string | null>(null);
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<"full" | "partial">("full");

  // Same tier precedence the server uses: program -> global settings -> defaults.
  const { tiers: groupTiers, source: tierSource } = useGroupTiers(program.group_tiers);

  // Package / seasonal pricing (only when the admin configured package rates).
  const packageMode = hasPackagePricing(program);
  const packageOptions = availableOptions(program);
  const [packageType, setPackageType] = useState<PackageType | null>(packageOptions.packages[0] ?? null);
  const [accommodation, setAccommodation] = useState<AccommodationType | null>(
    packageOptions.accommodations[0] ?? null
  );

  // Preselect from the program page's price table (?package=gold&hotel=with-hotel).
  useEffect(() => {
    if (!packageMode || typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const pkg = params.get("package");
    const hotel = params.get("hotel");
    if (isPackageType(pkg) && packageOptions.packages.includes(pkg)) setPackageType(pkg);
    if (isAccommodationType(hotel) && packageOptions.accommodations.includes(hotel)) setAccommodation(hotel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [packageMode]);

  const [formData, setFormData] = useState<BookingFormData>({
    fullName: "",
    email: "",
    phone: "",
    numberOfTravelers: 1,
    travelDate: undefined,
    specialRequests: "",
  });

  // Local calendar day the price is resolved for (avoids the UTC shift of toISOString).
  const pricingDate = toDateKey(formData.travelDate ?? new Date());
  const packagePrice =
    packageMode && packageType && accommodation
      ? resolvePackagePrice(program, {
          date: pricingDate,
          packageType,
          accommodation,
          numberOfTravelers: formData.numberOfTravelers,
        })
      : null;
  const legacyPrice = getTieredPrice(formData.numberOfTravelers, program.price, groupTiers, tierSource);
  const tiered = packageMode
    ? {
        ...legacyPrice,
        pricePerPerson: packagePrice?.pricePerPerson ?? 0,
        basePricePerPerson: packagePrice?.pricePerPerson ?? 0,
        baseTotal: packagePrice?.total ?? 0,
        total: packagePrice?.total ?? 0,
        savings: 0,
      }
    : legacyPrice;
  // One quote for everything shown, charged and sent to the server — the same
  // rules the server applies in validate-price / verify-payment.
  const selectedServiceList = (program.services || []).filter((s) => selectedServices.includes(s.documentId));
  const quote = buildQuote({
    tripTotal: tiered.total,
    services: selectedServiceList,
    numberOfTravelers: formData.numberOfTravelers,
    promo: appliedPromo?.code ?? null,
    paymentMethod,
  });

  const packageSummary =
    packageMode && packageType && accommodation
      ? `${PACKAGE_META[packageType].label} · ${ACCOMMODATION_LABEL[accommodation]}`
      : null;

  // Load availability
  useEffect(() => {
    const loadAvailability = async () => {
      try {
        setIsLoadingAvailability(true);
        // Fetch 90 days of availability
        const today = new Date();
        const endDate = new Date();
        endDate.setDate(today.getDate() + 90);

        const response = await fetchProgramAvailability(
          program.documentId,
          today.toISOString().split("T")[0],
          endDate.toISOString().split("T")[0]
        );

        // Create map of date -> { spots, status }
        const map: Record<string, { spots: number; status: string }> = {};
        response.data.forEach((item) => {
          // Only include dates that are available and not sold-out/cancelled
          if (
            item.isAvailable &&
            item.availableSpots > 0 &&
            item.availabilityStatus !== "sold-out" &&
            item.availabilityStatus !== "cancelled"
          ) {
            map[item.date] = {
              spots: item.availableSpots,
              status: item.availabilityStatus
            };
          }
        });

        setAvailabilityMap(map);
      } catch (error) {
        console.error("Error loading availability:", error);
      } finally {
        setIsLoadingAvailability(false);
      }
    };
    loadAvailability();
  }, [program.documentId]);

  const verifyBookingMutation = useMutation({
    mutationFn: (data: { orderID: string; bookingData: any }) =>
      verifyBookingPayment(data.orderID, data.bookingData),
    onSuccess: async (data: any) => {
      await handleBookingSuccess(data);
    },
    onError: (error: any) => {
      console.error("Verification error:", error);
      // Show recovery screen — payment was captured but booking failed
      setPaymentStep('error');
      toast.error("Payment was received but booking creation failed. Please contact us with your PayPal reference.");
    }
  });

  const handleBookingSuccess = async (data: any) => {
    queryClient.invalidateQueries({ queryKey: ["userBookings"] });

    try {
      const invoiceNumber = `INV-${Date.now()}-${data.data.documentId}`;
      const finalAmount = quote.total;

      const invoiceData = {
        invoiceNumber,
        bookingId: data.data.documentId,
        customerName: formData.fullName,
        customerEmail: formData.email,
        customerPhone: formData.phone,
        tripName: program.title,
        tripDate: formData.travelDate!.toISOString(),
        tripDuration: program.duration,
        numberOfTravelers: formData.numberOfTravelers,
        pricePerPerson: tiered.pricePerPerson,
        totalAmount: finalAmount,
        bookingType: "program" as const,
        bookingDate: new Date().toISOString(),
        services: (program.services || [])
          .filter(s => selectedServices.includes(s.documentId))
          .map(s => ({
            name: s.name,
            price: s.type === 'per_person' ? s.price * formData.numberOfTravelers : s.price
          })),
      };

      // Receipt for the customer (promo use is counted on the server).
      await downloadInvoicePDF(invoiceData, `invoice-${invoiceNumber}.pdf`);

      // Send WhatsApp notification (non-blocking, don't redirect)
      try {
        const discountText = appliedPromo ? `\n• Discount: -$${quote.discount.toFixed(2)} (${appliedPromo.code.code})` : "";
        const servicesText = selectedServices.length > 0
          ? `\n• Services: ${(program.services || [])
            .filter(s => selectedServices.includes(s.documentId))
            .map(s => `${s.name} ($${s.price})`)
            .join(", ")}`
          : "";
        const paymentMethodText = paymentMethod === "partial"
          ? `\n• Payment: 30% PayPal ($${paypalAmount.toFixed(2)}) + 70% Face-to-Face ($${faceToFaceAmount.toFixed(2)})`
          : `\n• Payment: Full amount via PayPal`;
        const whatsAppMessage = `🎉 *Booking Confirmed via PayPal*\n\n📋 *Details:*\n• Tour: ${program.title}\n• Customer: ${formData.fullName}\n• Email: ${formData.email}\n• Phone: ${formData.phone}\n• Travelers: ${formData.numberOfTravelers}\n${packageSummary ? `• Package: ${packageSummary}${packagePrice?.season ? ` (${packagePrice.season})` : ""}\n` : ""}• Date: ${format(formData.travelDate!, "PPP")}${servicesText}${discountText}${paymentMethodText}\n• Total: $${finalAmount.toFixed(2)}\n• PayPal Ref: ${paymentRef || 'N/A'}\n\nPayment confirmed ✅`;
        const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(whatsAppMessage)}`;
        trackWhatsAppBooking(program.title, program.documentId, finalAmount);
        window.open(whatsappUrl, "_blank");
      } catch (waError) {
        console.error("WhatsApp notification failed (non-fatal):", waError);
      }

      toast.success("Booking confirmed! Invoice downloaded.");
      router.push(`/booking/success?bookingId=${data.data.documentId}`);
    } catch (error) {
      console.error("Post-booking processing error:", error);
      // Even if PDF/Invoice fails, booking is done
      router.push(`/booking/success?bookingId=${data.data.documentId}`);
    }
  };


  const handlePaymentSuccess = (details: any) => {
    const orderId: string = details?.id || details?.orderID || 'UNKNOWN';
    setPaymentRef(orderId);
    toast.success("Payment successful! Verifying and finalizing booking...");
    const finalAmount = quote.total;

    verifyBookingMutation.mutate({
      orderID: orderId,
      bookingData: {
        cluster: clusterSlug,
        fullName: formData.fullName,
        email: formData.email,
        phone: formData.phone,
        numberOfTravelers: formData.numberOfTravelers,
        travelDate: formData.travelDate!.toISOString(),
        specialRequests: formData.specialRequests,
        programId: program.documentId,
        totalAmount: finalAmount,
        ...(packageMode
          ? {
              packageType,
              accommodationOption: accommodation,
              pricingDate,
              pricingSeason: packagePrice?.season ?? null,
              pricePerPerson: tiered.pricePerPerson,
            }
          : {}),
        paymentMethod: quote.paymentMethod,
        paypalAmount: quote.payNow,
        faceToFaceAmount: quote.payLater,
        promoCodeId: appliedPromo?.code.documentId,
        discountAmount: quote.discount || undefined,
        selectedServices,
      }
    });
  };

  const handlePaymentError = (error: any) => {
    console.error("PayPal Error:", error);
    setPaymentError("Payment failed or was cancelled. Please try again.");
    toast.error("Payment failed. Please try again or use a different payment method.");
  };

  const handlePaymentCancel = () => {
    toast.info("Payment cancelled. You can try again when ready.");
  };

  const handleProceedToPayment = async (e?: React.SyntheticEvent) => {
    e?.preventDefault();
    const form = document.getElementById("booking-form") as HTMLFormElement | null;
    if (form && !form.reportValidity()) return;
    setPaymentError(null);

    // Validate fields
    if (!formData.fullName || !formData.email || !formData.phone) {
      toast.error("Please fill in all required fields");
      return;
    }

    if (!formData.travelDate) {
      toast.error(t("booking.selectDate"));
      return;
    }

    if (packageMode && !packagePrice) {
      toast.error("Please choose a package and accommodation option that is available");
      return;
    }

    // Validate availability
    if (formData.travelDate) {
      const dateStr = formData.travelDate.toISOString().split("T")[0];
      if (Object.keys(availabilityMap).length > 0) {
        const availability = availabilityMap[dateStr];
        if (!availability) {
          toast.error("Selected date is not available");
          return;
        }
        if (availability.status === "sold-out" || availability.status === "cancelled") {
          toast.error("Date is not available");
          return;
        }
        if (formData.numberOfTravelers > availability.spots) {
          toast.error(`Only ${availability.spots} spots available`);
          return;
        }
      }
    }

    // Ask the server to quote the same booking before any money moves, so a
    // stale price or an invalid promo is caught here and not after PayPal.
    try {
      const check = await validateBookingPrice(
        quote.total,
        formData.numberOfTravelers,
        program.documentId,
        undefined,
        undefined,
        {
          travelDate: formData.travelDate!.toISOString(),
          pricingDate,
          packageType: packageMode ? packageType : null,
          accommodationOption: packageMode ? accommodation : null,
          selectedServices,
          promoCodeId: appliedPromo?.code.documentId,
          paymentMethod,
        }
      );
      if (!check.valid) {
        toast.error(check.message || "The price has changed. Please refresh and try again.");
        return;
      }
    } catch {
      toast.error("Could not confirm the price right now. Please try again.");
      return;
    }

    // Set step to payment
    setPaymentStep("payment");
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Main action: send an inquiry (no account, no payment). It is saved in
  // Strapi (which emails the team) and opened in WhatsApp for a quick reply.
  const handleSendInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName || !formData.email || !formData.phone) {
      toast.error(t("booking.fillContact"));
      return;
    }
    if (packageMode && !packagePrice) {
      toast.error("Please choose a package and accommodation option that is available");
      return;
    }

    const honeypot = (e.currentTarget as HTMLFormElement).elements.namedItem("website") as HTMLInputElement | null;
    const travelDateKey = formData.travelDate ? toDateKey(formData.travelDate) : null;

    setIsSendingInquiry(true);
    try {
      const res = await fetch("/api/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: formData.fullName,
          email: formData.email,
          phone: formData.phone,
          message: formData.specialRequests,
          programId: program.documentId,
          programTitle: program.title,
          travelDate: travelDateKey,
          pricingDate,
          numberOfTravelers: formData.numberOfTravelers,
          packageType: packageMode ? packageType : undefined,
          accommodationOption: packageMode ? accommodation : undefined,
          selectedServices,
          source: "program-page",
          cluster: clusterSlug,
          website: honeypot?.value || "",
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || "Could not send your inquiry. Please try again.");

      setInquirySent(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
      toast.success(t("inquiry.success"));

      const servicesText = selectedServiceList.length
        ? `\n• Add-ons: ${selectedServiceList.map((s) => s.name).join(", ")}`
        : "";
      const message =
        `👋 *New trip inquiry*\n\n• Tour: ${program.title}\n• Name: ${formData.fullName}\n• Email: ${formData.email}` +
        `\n• Phone: ${formData.phone}\n• Travelers: ${formData.numberOfTravelers}` +
        `\n• Date: ${formData.travelDate ? format(formData.travelDate, "PPP") : "Flexible"}` +
        (packageSummary ? `\n• Package: ${packageSummary}${packagePrice?.season ? ` (${packagePrice.season})` : ""}` : "") +
        servicesText +
        `\n• Estimated total: $${quote.total.toFixed(2)}` +
        (formData.specialRequests ? `\n• Notes: ${formData.specialRequests}` : "");
      trackWhatsAppBooking(program.title, program.documentId, quote.total);
      window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, "_blank");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send your inquiry. Please try again.");
    } finally {
      setIsSendingInquiry(false);
    }
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === "numberOfTravelers" ? parseInt(value) || 1 : value,
    }));
  };

  const isDateAvailable = (date: Date): boolean => {
    // If no availability data loaded yet or empty, allow all future dates
    if (Object.keys(availabilityMap).length === 0) return true;
    const dateStr = date.toISOString().split("T")[0];
    return !!availabilityMap[dateStr]; // true if date exists in map (implies spots > 0 from fetch logic)
  };

  const isDateDisabled = (date: Date): boolean => {
    // Disable past dates
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (date < today) return true;

    // If availability data exists, check if date is available
    if (Object.keys(availabilityMap).length > 0 && !isDateAvailable(date)) return true;

    return false;
  };

  // Get available spots for selected date
  const getSelectedDateSpots = (): number | null => {
    if (!formData.travelDate) return null;
    const dateStr = formData.travelDate.toISOString().split("T")[0];
    return availabilityMap[dateStr]?.spots ?? null;
  };

  // Get availability status for selected date
  const getSelectedDateStatus = (): string | null => {
    if (!formData.travelDate) return null;
    const dateStr = formData.travelDate.toISOString().split("T")[0];
    return availabilityMap[dateStr]?.status ?? null;
  };

  // Get status badge color
  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case "available":
        return "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300";
      case "limited":
        return "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300";
      case "sold-out":
        return "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300";
      case "cancelled":
        return "bg-gray-100 text-gray-700 dark:bg-gray-900 dark:text-gray-300";
      default:
        return "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300";
    }
  };

  const handlePromoApplied = (promoCode: PromoCode, discountAmount: number, finalPrice: number) => {
    setAppliedPromo({ code: promoCode, discountAmount, finalPrice });
  };

  const handlePromoRemoved = () => {
    setAppliedPromo(null);
  };



  const handleServiceToggle = (serviceId: string) => {
    setSelectedServices(prev =>
      prev.includes(serviceId)
        ? prev.filter(id => id !== serviceId)
        : [...prev, serviceId]
    );
  };

  const servicesTotal = quote.servicesTotal;

  // Subtotal before promo (trip + add-ons); the promo applies to all of it.
  const totalAmount = quote.subtotal;
  const finalAmount = quote.total;
  const paypalAmount = quote.payNow;
  const faceToFaceAmount = quote.payLater;
  const firstImage = program.images?.[0];
  const imageUrl = firstImage?.imageUrl
    ? getImageUrl(firstImage.imageUrl as string)
    : firstImage
      ? getImageUrl(firstImage as any)
      : "/placeholder.svg";

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary/20">
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Back Button */}
        <Link
          href={programPath(program)}
          className="inline-flex items-center gap-2 text-primary hover:underline mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          {t("booking.backToProgram")}
        </Link>

        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl md:text-4xl font-bold mb-2 text-brand-gradient">
            {t("booking.requestTrip")}
          </h1>
          <p className="text-muted-foreground">
            Send us an inquiry for {program.title}. No account needed. Prefer to confirm right away? You can pay online with PayPal.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {/* Left Column - Form */}
          <div className="md:col-span-2">
            {inquirySent && (
              <Alert className="mb-6 border-green-500/40 bg-green-500/5">
                <Check className="h-4 w-4 text-green-600" />
                <AlertTitle>{t("booking.inquirySent")}</AlertTitle>
                <AlertDescription>
                  Thanks, {formData.fullName.split(" ")[0] || "traveler"}! We received your request for {program.title} and will
                  contact you at {formData.email} or {formData.phone} shortly. We also opened WhatsApp in case you want a faster reply.
                </AlertDescription>
              </Alert>
            )}

            {paymentStep === "payment" && (
              <div className="mb-6 animate-in slide-in-from-top-4 fade-in duration-500">
                <Card className="border-primary/20 shadow-xl border-l-4 border-l-primary bg-primary/5">
                  <CardContent className="p-6">
                    <h3 className="text-xl font-bold mb-2">Review & Pay</h3>
                    <p className="text-muted-foreground mb-4">
                      Please review your details on the right and proceed with payment to confirm your booking.
                    </p>

                    {paymentError && (
                      <Alert variant="destructive" className="mb-4">
                        <AlertCircle className="h-4 w-4" />
                        <AlertTitle>Payment Error</AlertTitle>
                        <AlertDescription>{paymentError}</AlertDescription>
                      </Alert>
                    )}

                    <div className="max-w-md mx-auto mt-6">
                      {/* Payment Method Selection */}
                      <div className="space-y-3 mb-6">
                        <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Choose Payment Method</p>
                        <div className="grid grid-cols-1 gap-3">
                          <button
                            type="button"
                            onClick={() => setPaymentMethod("full")}
                            className={`flex items-center gap-3 p-4 rounded-xl border-2 transition-all duration-200 text-left ${
                              paymentMethod === "full"
                                ? "border-primary bg-primary/5 shadow-md"
                                : "border-border hover:border-primary/50 bg-card"
                            }`}
                          >
                            <div className={`p-2 rounded-lg ${paymentMethod === "full" ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
                              <CreditCard className="w-5 h-5" />
                            </div>
                            <div className="flex-1">
                              <p className="font-semibold text-sm">Pay Full Amount Online</p>
                              <p className="text-xs text-muted-foreground">Pay 100% via PayPal now</p>
                            </div>
                            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                              paymentMethod === "full" ? "border-primary" : "border-muted-foreground/30"
                            }`}>
                              {paymentMethod === "full" && <div className="w-2.5 h-2.5 rounded-full bg-primary" />}
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => setPaymentMethod("partial")}
                            className={`flex items-center gap-3 p-4 rounded-xl border-2 transition-all duration-200 text-left ${
                              paymentMethod === "partial"
                                ? "border-primary bg-primary/5 shadow-md"
                                : "border-border hover:border-primary/50 bg-card"
                            }`}
                          >
                            <div className={`p-2 rounded-lg ${paymentMethod === "partial" ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
                              <Handshake className="w-5 h-5" />
                            </div>
                            <div className="flex-1">
                              <p className="font-semibold text-sm">Pay 30% Now, 70% Face-to-Face</p>
                              <p className="text-xs text-muted-foreground">Pay deposit online, rest on arrival</p>
                            </div>
                            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                              paymentMethod === "partial" ? "border-primary" : "border-muted-foreground/30"
                            }`}>
                              {paymentMethod === "partial" && <div className="w-2.5 h-2.5 rounded-full bg-primary" />}
                            </div>
                          </button>
                        </div>
                      </div>

                      {paymentMethod === "partial" && (
                        <div className="mb-4 p-3 rounded-lg bg-amber-50 border border-amber-200 text-sm">
                          <p className="text-amber-800 font-medium">Payment Breakdown:</p>
                          <p className="text-amber-700">Pay now via PayPal: <strong>${paypalAmount.toFixed(2)}</strong> (30%)</p>
                          <p className="text-amber-700">Pay on arrival: <strong>${faceToFaceAmount.toFixed(2)}</strong> (70%)</p>
                        </div>
                      )}

                      <PayPalPayment
                        amount={paypalAmount}
                        currency="USD"
                        onSuccess={handlePaymentSuccess}
                        onError={handlePaymentError}
                        onCancel={handlePaymentCancel}
                      />
                      <Button
                        variant="ghost"
                        onClick={() => setPaymentStep("details")}
                        className="w-full mt-4"
                        disabled={verifyBookingMutation.isPending}
                      >
                        Back to Details
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Error Recovery: payment captured, booking creation failed */}
            {paymentStep === "error" && (
              <div className="mb-6 animate-in slide-in-from-top-4 fade-in duration-500">
                <Card className="border-destructive/30 shadow-xl border-l-4 border-l-destructive bg-destructive/5">
                  <CardContent className="p-6 space-y-4">
                    <div className="flex items-start gap-3">
                      <AlertCircle className="w-6 h-6 text-destructive mt-0.5 flex-shrink-0" />
                      <div>
                        <h3 className="text-lg font-bold text-destructive">Payment received, but booking failed</h3>
                        <p className="text-sm text-muted-foreground mt-1">
                          Your payment was successfully captured by PayPal, but we encountered an error
                          creating your booking record. <strong>You have NOT been charged twice.</strong>
                        </p>
                      </div>
                    </div>

                    {paymentRef && (
                      <div className="rounded-lg bg-muted p-4 space-y-1">
                        <p className="text-xs text-muted-foreground uppercase tracking-wide font-semibold">PayPal Reference ID</p>
                        <p className="font-mono text-sm font-bold break-all select-all text-foreground">{paymentRef}</p>
                        <p className="text-xs text-muted-foreground">Screenshot or copy this before contacting us.</p>
                      </div>
                    )}

                    <p className="text-sm text-muted-foreground">
                      Please contact us with this reference and we will manually confirm your booking within 24 hours.
                    </p>

                    <Button
                      className="w-full"
                      onClick={() => {
                        const msg = `Hi, I paid via PayPal (Ref: ${paymentRef}) for "${program.title}" but my booking was not confirmed. Please help.`;
                        window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, '_blank');
                      }}
                    >
                      Contact Us on WhatsApp
                    </Button>
                  </CardContent>
                </Card>
              </div>
            )}

            <Card className="border-primary/20 shadow-xl mt-6">
              <CardHeader>
                <CardTitle>{t("booking.yourRequest")}</CardTitle>
              </CardHeader>
              <CardContent>
                <form id="booking-form" onSubmit={handleSendInquiry} className={`space-y-6 ${paymentStep === "payment" || paymentStep === "error" ? "opacity-50 pointer-events-none grayscale" : ""}`}>
                  {/* Personal Information */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold flex items-center gap-2">
                      <Users className="w-5 h-5 text-primary" />
                      {t("booking.personalInfo")}
                    </h3>

                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="fullName">
                          {t("booking.fullName")} <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          id="fullName"
                          name="fullName"
                          value={formData.fullName}
                          onChange={handleInputChange}
                          placeholder="Enter your full name"
                          required
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="email">
                          {t("inquiry.email")} <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          id="email"
                          name="email"
                          type="email"
                          value={formData.email}
                          onChange={handleInputChange}
                          placeholder="Enter your email"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="phone">
                        {t("booking.phone")} <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        id="phone"
                        name="phone"
                        type="tel"
                        value={formData.phone}
                        onChange={handleInputChange}
                        placeholder="+20 123 456 7890"
                        required
                      />
                    </div>
                  </div>

                  <Separator />

                  {/* Trip Details */}
                  <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500 delay-200">
                    <h3 className="text-lg font-semibold flex items-center gap-2">
                      <CalendarIcon className="w-5 h-5 text-primary" />
                      {t("booking.tripDetails")}
                    </h3>

                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="numberOfTravelers">
                          {t("booking.travelers")} <span className="text-red-500">*</span>
                        </Label>
                        <div className="flex items-center gap-3">
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() => {
                              const currentVal = parseInt(String(formData.numberOfTravelers));
                              const newValue = Math.max(1, currentVal - 1);
                              setFormData(prev => ({ ...prev, numberOfTravelers: newValue }));
                            }}
                            className="h-10 w-10 rounded-full border-primary/20 hover:bg-primary/10 hover:text-primary transition-colors"
                          >
                            <span className="text-xl font-medium">-</span>
                          </Button>
                          <div className="flex-1 max-w-[80px] text-center">
                            <span className="text-xl font-bold text-primary">{formData.numberOfTravelers}</span>
                            <p className="text-xs text-muted-foreground">Person{Number(formData.numberOfTravelers) !== 1 ? 's' : ''}</p>
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() => {
                              const currentVal = parseInt(String(formData.numberOfTravelers));
                              const newValue = Math.min(50, currentVal + 1);
                              setFormData(prev => ({ ...prev, numberOfTravelers: newValue }));
                            }}
                            className="h-10 w-10 rounded-full border-primary/20 hover:bg-primary/10 hover:text-primary transition-colors"
                          >
                            <span className="text-xl font-medium">+</span>
                          </Button>
                          <input
                            type="hidden"
                            name="numberOfTravelers"
                            value={formData.numberOfTravelers}
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="travelDate">
                          {t("booking.date")} <span className="text-red-500">*</span>
                        </Label>
                        <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
                          <PopoverTrigger asChild>
                            <Button
                              type="button"
                              variant="outline"
                              className="w-full justify-between"
                            >
                              {formData.travelDate ? (
                                format(formData.travelDate, "PPP")
                              ) : (
                                <span className="text-muted-foreground">Select date</span>
                              )}
                              <ChevronDownIcon className="h-4 w-4 opacity-50" />
                            </Button>
                          </PopoverTrigger>
                          {formData.travelDate && getSelectedDateSpots() !== null && (
                            <div className="mt-2 space-y-1">
                              <div className="flex items-center gap-2">
                                <Check className="w-3 h-3 text-primary" />
                                <span className="text-xs font-medium text-foreground">
                                  {getSelectedDateSpots()} spot{getSelectedDateSpots() === 1 ? '' : 's'} available
                                </span>
                              </div>
                              {getSelectedDateStatus() && (
                                <div className="flex items-center gap-2">
                                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${getStatusBadgeClass(getSelectedDateStatus()!)}`}>
                                    {getSelectedDateStatus() === "available" ? "✓ Available" :
                                      getSelectedDateStatus() === "limited" ? "⚠ Limited Spots" :
                                        getSelectedDateStatus() === "sold-out" ? "✕ Sold Out" :
                                          getSelectedDateStatus() === "cancelled" ? "✕ Cancelled" :
                                            getSelectedDateStatus()}
                                  </span>
                                </div>
                              )}
                            </div>
                          )}
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                              mode="single"
                              selected={formData.travelDate}
                              onSelect={(date) => {
                                setFormData((prev) => ({ ...prev, travelDate: date }));
                                if (date) setIsCalendarOpen(false);
                              }}
                              disabled={isDateDisabled}
                              initialFocus
                            />
                          </PopoverContent>
                        </Popover>
                      </div>
                    </div>
                  </div>

                  {/* Package & accommodation */}
                  {packageMode && (
                    <>
                      <Separator />
                      <PackagePicker
                        program={program}
                        packageType={packageType}
                        accommodation={accommodation}
                        onPackageChange={setPackageType}
                        onAccommodationChange={setAccommodation}
                      />
                      {!packagePrice && (
                        <p className="text-sm text-red-500">
                          This combination is not offered for the selected date. Please pick another option.
                        </p>
                      )}
                    </>
                  )}

                  {/* Services Selection */}
                  {program.services && program.services.length > 0 && (
                    <>
                      <Separator />
                      <div className="space-y-4">
                        <h3 className="text-lg font-semibold flex items-center gap-2">
                          <Check className="w-5 h-5 text-primary" />
                          {t("booking.enhance")}
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {program.services.map((service) => {
                            const isSelected = selectedServices.includes(service.documentId);
                            return (
                              <div
                                key={service.documentId}
                                onClick={() => handleServiceToggle(service.documentId)}
                                className={`relative flex flex-col p-4 border rounded-xl cursor-pointer transition-all duration-300 hover:shadow-md ${isSelected
                                  ? "border-primary bg-primary/5 shadow-sm"
                                  : "border-border hover:border-primary/50 bg-card"
                                  }`}
                              >
                                {isSelected && (
                                  <div className="absolute top-3 right-3 text-primary bg-background rounded-full p-1 shadow-sm">
                                    <Check className="w-4 h-4" />
                                  </div>
                                )}

                                <div className="flex gap-4 items-start mb-3">
                                  {service.image ? (
                                    <div className="relative w-20 h-20 rounded-lg overflow-hidden flex-shrink-0 bg-muted">
                                      <Image
                                        src={getImageUrl(service.image)}
                                        alt={service.name}
                                        fill
                                        className="object-cover transition-transform hover:scale-105"
                                      />
                                    </div>
                                  ) : (
                                    <div className="w-20 h-20 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                                      <DollarSign className="w-8 h-8 text-muted-foreground/50" />
                                    </div>
                                  )}

                                  <div className="flex-1 min-w-0">
                                    <h4 className="font-semibold text-base leading-tight mb-1 pr-6">{service.name}</h4>
                                    <p className="text-sm font-bold text-primary">
                                      +${service.price}
                                      <span className="text-xs font-normal text-muted-foreground ml-1">
                                        {service.type === 'per_person' ? '/ person' : '/ booking'}
                                      </span>
                                    </p>
                                  </div>
                                </div>

                                {service.description && (
                                  <div className="text-sm text-muted-foreground line-clamp-2 leading-relaxed" dangerouslySetInnerHTML={{ __html: sanitizeHTML(service.description) }} />
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="specialRequests">{t("booking.specialRequests")}</Label>
                    <Textarea
                      id="specialRequests"
                      name="specialRequests"
                      value={formData.specialRequests}
                      onChange={handleInputChange}
                      placeholder="Any dietary restrictions, accessibility needs, or special requests..."
                      rows={4}
                    />
                  </div>

                  <Separator />

                  {/* Promo Code */}
                  <div className="space-y-4">
                    <PromoCodeInput
                      totalAmount={totalAmount}
                      programId={program.documentId}
                      userEmail={formData.email}
                      onPromoApplied={handlePromoApplied}
                      onPromoRemoved={handlePromoRemoved}
                    />
                  </div>

                  <Separator />

                  {/* Spam trap: hidden from people, bots fill it in */}
                  <input
                    type="text"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                    aria-hidden="true"
                    className="hidden"
                  />

                  {/* Main action: inquiry. Secondary: pay now with PayPal. */}
                  <Button
                    type="submit"
                    size="lg"
                    className="w-full bg-gradient-to-r from-primary to-amber-600 hover:from-primary/90 hover:to-amber-600/90 text-white text-lg py-6"
                    disabled={isSendingInquiry || verifyBookingMutation.isPending}
                  >
                    {isSendingInquiry ? (
                      <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        {t("inquiry.sending")}
                      </>
                    ) : (
                      <span className="font-bold">{t("inquiry.send")}</span>
                    )}
                  </Button>
                  <p className="text-center text-sm text-muted-foreground">
                    {t("booking.freeNote")}
                  </p>

                  <div className="flex items-center gap-3 text-xs uppercase tracking-wide text-muted-foreground">
                    <Separator className="flex-1" />
                    or confirm now
                    <Separator className="flex-1" />
                  </div>

                  <Button
                    type="button"
                    size="lg"
                    variant="outline"
                    className="w-full py-6"
                    onClick={handleProceedToPayment}
                    disabled={isSendingInquiry || verifyBookingMutation.isPending}
                  >
                    {verifyBookingMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        {t("booking.processing")}
                      </>
                    ) : (
                      <>
                        <CreditCard className="mr-2 h-5 w-5" />
                        {t("booking.payPal")}
                      </>
                    )}
                  </Button>
                  <p className="text-center text-sm text-muted-foreground">
                    Secure payment via PayPal, in full or a 30% deposit. A travel date is required.
                  </p>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Summary */}
          <div className="md:col-span-1">
            <div className="sticky top-24 space-y-6 z-10">
              {/* Program Summary */}
              <Card className="border-primary/20 shadow-2xl overflow-hidden backdrop-blur-sm bg-card/95 sticky top-24 transition-all duration-300 hover:shadow-primary/10">
                <div className="relative h-48 group">
                  <Image
                    src={imageUrl}
                    alt={program.title}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1440px) 50vw, 400px"
                    className="object-cover transition-transform duration-700 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4 text-white">
                    <h3 className="text-lg font-bold line-clamp-2 leading-tight drop-shadow-md">{program.title}</h3>
                  </div>
                </div>
                <CardContent className="p-6 space-y-4">
                  {program.Location && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground bg-secondary/50 p-2 rounded-md">
                      <MapPin className="w-4 h-4 text-primary" />
                      <span className="font-medium text-foreground">{program.Location}</span>
                    </div>
                  )}

                  {program.startTime && program.endTime && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Clock className="w-4 h-4" />
                      {program.startTime} - {program.endTime}
                    </div>
                  )}

                  {program.meetingPoint && (
                    <div className="space-y-1">
                      <p className="text-sm font-semibold">Meeting Point:</p>
                      <p className="text-sm text-muted-foreground">{program.meetingPoint}</p>
                    </div>
                  )}

                  <Separator />

                  {/* Price Breakdown */}
                  <div className="space-y-2">
                    {packageSummary && (
                      <div className="flex justify-between text-sm">
                        <span>{t("booking.package")}</span>
                        <span className="font-semibold">{packageSummary}</span>
                      </div>
                    )}
                    {packagePrice?.season && (
                      <div className="flex justify-between text-sm text-amber-600">
                        <span>{t("booking.seasonalRate")}</span>
                        <span className="font-semibold">{packagePrice.season}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-sm">
                      <span>{t("booking.pricePerPerson")}</span>
                      <span className="font-semibold">
                        ${tiered.pricePerPerson.toFixed(2)}
                        {tiered.savings > 0 && (
                          <span className="text-muted-foreground line-through ml-2 text-xs">
                            ${tiered.basePricePerPerson.toFixed(2)}
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>{t("booking.travelersCount")}</span>
                      <span className="font-semibold">{formData.numberOfTravelers}</span>
                    </div>

                    {tiered.savings > 0 && (
                      <div className="flex justify-between text-sm text-green-600">
                        <span>Group savings ({tiered.tierLabel}):</span>
                        <span className="font-semibold">-${tiered.savings.toFixed(2)}</span>
                      </div>
                    )}

                    {/* Selected Services Summary */}
                    {selectedServices.length > 0 && (
                      <div className="pt-2 pb-2 space-y-1">
                        <p className="text-xs font-semibold text-muted-foreground">Add-ons:</p>
                        {(program.services || [])
                          .filter(s => selectedServices.includes(s.documentId))
                          .map(service => (
                            <div key={service.documentId} className="flex justify-between text-sm text-muted-foreground">
                              <span>+ {service.name}</span>
                              <span>${service.type === 'per_person'
                                ? (service.price * formData.numberOfTravelers).toFixed(2)
                                : service.price.toFixed(2)}
                              </span>
                            </div>
                          ))
                        }
                      </div>
                    )}

                    {servicesTotal > 0 && (
                      <div className="flex justify-between text-sm text-blue-600">
                        <span>{t("booking.services")}</span>
                        <span className="font-semibold">+${servicesTotal.toFixed(2)}</span>
                      </div>
                    )}

                    {appliedPromo && (
                      <>
                        <div className="flex justify-between text-sm">
                          <span>{t("booking.subtotal")}</span>
                          <span className="font-semibold">${totalAmount.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-sm text-green-600">
                          <span>Discount ({appliedPromo.code.code}):</span>
                          <span className="font-semibold">-${quote.discount.toFixed(2)}</span>
                        </div>
                      </>
                    )}

                    <Separator />
                    <div className="flex justify-between text-lg font-bold">
                      <span className="flex items-center gap-2">
                        <DollarSign className="w-5 h-5 text-primary" />
                        {t("booking.totalAmount")}
                      </span>
                      <span className="text-primary">${finalAmount.toFixed(2)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Security Badge */}
              <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-amber-600/5 p-4">
                <div className="flex items-start gap-3">
                  <Check className="w-5 h-5 text-green-500 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-semibold text-sm">Secure Booking</p>
                    <p className="text-xs text-muted-foreground">
                      {t("booking.secureNote")}
                    </p>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div >
  );
}
