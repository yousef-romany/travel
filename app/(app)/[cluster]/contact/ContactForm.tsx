"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { toast } from "sonner";
import { Loader2, Send, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useClusterSlug, useT } from "@/components/ClusterProvider";

const contactSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  phone: z.string().min(6, "Please enter a phone or WhatsApp number"),
  subject: z.string().optional(),
  travelDate: z.string().optional(),
  travelers: z.string().optional(),
  message: z.string().min(10, "Message must be at least 10 characters"),
  website: z.string().optional(),
});

type ContactFormValues = z.infer<typeof contactSchema>;

const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "201030354067";

const FIELD =
  "h-12 w-full rounded-xl border border-primary/25 bg-background/60 px-4 text-base text-primary placeholder:text-primary/40 transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25";
const LABEL = "mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-primary/80";

/**
 * The trip inquiry form. Every message is saved in Strapi (which emails the
 * team) and then opened in WhatsApp for a quicker reply. No account needed.
 */
export default function ContactForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const clusterSlug = useClusterSlug();
  const t = useT();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactFormValues>({ resolver: zodResolver(contactSchema) });

  const onSubmit = async (data: ContactFormValues) => {
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: data.name,
          email: data.email,
          phone: data.phone,
          programTitle: data.subject || undefined,
          travelDate: data.travelDate || undefined,
          numberOfTravelers: Number(data.travelers) || 1,
          message: data.message,
          source: "contact-page",
          cluster: clusterSlug,
          website: data.website || "",
        }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.error || "Failed to send message. Please try again.");

      toast.success(t("inquiry.success"));
      const text =
        `👋 *New inquiry*\n\n• Name: ${data.name}\n• Email: ${data.email}\n• Phone: ${data.phone}` +
        (data.subject ? `\n• Trip: ${data.subject}` : "") +
        (data.travelDate ? `\n• Date: ${data.travelDate}` : "") +
        (data.travelers ? `\n• Travelers: ${data.travelers}` : "") +
        `\n\n${data.message}`;
      window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`, "_blank");
      reset();
    } catch (error: unknown) {
      console.error("Contact form error:", error);
      toast.error(error instanceof Error ? error.message : "Failed to send message. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const err = (msg?: string) => (msg ? <span className="mt-1 block text-sm text-red-400">{msg}</span> : null);

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-8">
      <fieldset className="space-y-4">
        <legend className="mb-4 text-lg font-bold text-primary [font-family:var(--font-display),serif]">About you</legend>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="block">
            <span className={LABEL}>{t("inquiry.fullName")} *</span>
            <input {...register("name")} autoComplete="name" placeholder="Your name" className={`${FIELD} ${errors.name ? "border-red-400" : ""}`} />
            {err(errors.name?.message)}
          </label>
          <label className="block">
            <span className={LABEL}>{t("inquiry.email")} *</span>
            <input {...register("email")} type="email" autoComplete="email" placeholder="you@email.com" className={`${FIELD} ${errors.email ? "border-red-400" : ""}`} />
            {err(errors.email?.message)}
          </label>
        </div>
        <label className="block">
          <span className={LABEL}>Phone / WhatsApp *</span>
          <input {...register("phone")} type="tel" autoComplete="tel" placeholder="+1 555 000 0000" className={`${FIELD} ${errors.phone ? "border-red-400" : ""}`} />
          {err(errors.phone?.message)}
        </label>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="mb-4 text-lg font-bold text-primary [font-family:var(--font-display),serif]">Your trip</legend>
        <label className="block">
          <span className={LABEL}>Trip or destination</span>
          <input {...register("subject")} placeholder="e.g. Cairo & Luxor, a Nile cruise, a custom trip…" className={FIELD} />
        </label>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="block">
            <span className={LABEL}>{t("inquiry.travelDate")}</span>
            <input {...register("travelDate")} type="date" className={`${FIELD} [color-scheme:dark]`} />
          </label>
          <label className="block">
            <span className={LABEL}>{t("inquiry.travelers")}</span>
            <input {...register("travelers")} type="number" min={1} max={200} placeholder="2" className={FIELD} />
          </label>
        </div>
        <label className="block">
          <span className={LABEL}>{t("inquiry.message")} *</span>
          <textarea
            {...register("message")}
            rows={5}
            placeholder="What would you like to see, how many days you have, the kind of hotels you like…"
            className={`${FIELD} h-auto resize-none py-3 ${errors.message ? "border-red-400" : ""}`}
          />
          {err(errors.message?.message)}
        </label>
        {/* Spam trap: hidden from people, bots fill it in */}
        <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 opacity-0" {...register("website")} />
      </fieldset>

      <div className="space-y-3">
        <Button type="submit" size="lg" data-season-accent="button" disabled={isSubmitting} className="h-14 w-full gap-2 text-lg font-bold">
          {isSubmitting ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <Send className="h-5 w-5" aria-hidden />}
          {isSubmitting ? t("inquiry.sending") : t("inquiry.send")}
        </Button>
        <p className="flex items-center justify-center gap-1.5 !text-sm !text-primary/70">
          <Lock className="h-3.5 w-3.5" aria-hidden />
          No account and no payment needed. We reply by email or WhatsApp.
        </p>
      </div>
    </form>
  );
}
