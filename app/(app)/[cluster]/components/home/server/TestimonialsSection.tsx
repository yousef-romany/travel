import dynamic from "next/dynamic";
import type { Testimonial } from "@/fetch/testimonials";
import { getT } from "@/lib/i18n/t";
import SectionHeading from "@/components/sections/SectionHeading";

// Carousel with SSR, so the review text is in the initial HTML.
const Testimonials = dynamic(() => import("@/components/testimonials"), {
  loading: () => <div className="h-96 animate-pulse rounded-lg bg-muted" />,
});

/**
 * Traveler reviews. Hidden entirely when there are no approved reviews yet
 * (an empty "no reviews" box does more harm than good on a homepage).
 */
export default async function TestimonialsSection({ testimonials }: { testimonials: Testimonial[] }) {
  if (!testimonials?.length) return null;
  const t = await getT();
  return (
    <section id="testimonials" className="relative !w-full overflow-hidden px-4 py-16 sm:px-6 sm:py-24 md:px-8 lg:px-12">
      <SectionHeading
        eyebrow={t("home.reviewsEyebrow")}
        title={t("home.reviewsTitle")}
        subtitle={t("home.reviewsSubtitle")}
      />
      <div className="relative z-10">
        <Testimonials testimonials={testimonials} showRelatedContent={true} />
      </div>
    </section>
  );
}
