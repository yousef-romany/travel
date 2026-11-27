import { Metadata } from "next";
import { fetchEventBySlug } from "@/fetch/events";
import { fetchEventTestimonials } from "@/fetch/testimonials";
import { UnifiedBreadcrumb } from "@/components/unified-breadcrumb";
import EventDetailContent from "./EventDetailContent";
import BreadcrumbSchema from "@/components/seo/BreadcrumbSchema";
import EventSchema from "@/components/seo/EventSchema";
import ReviewSchema from "@/components/seo/ReviewSchema";
import { notFound, permanentRedirect } from "next/navigation";
import { eventPath } from "@/lib/links";
import { DEFAULT_OG_IMAGE, metaDescription, SITE_URL } from "@/lib/seo-config";
import { localPath, setPageCluster } from "@/lib/i18n/request-store";
import { clusterSeo } from "@/lib/i18n/seo";

type Props = {
  params: Promise<{ slug: string }>;
};

async function baseMetadata({ params }: Props): Promise<Metadata> {
  try {
    const resolvedParams = await params;
    const slug = decodeURIComponent(resolvedParams.slug);
    const data = await fetchEventBySlug(slug);
    const event = data?.data;

    if (!event) {
      return {
        title: "Event Not Found",
        description: "The requested event could not be found.",
        robots: { index: false, follow: false },
      };
    }

    const imageUrl = event.featuredImage?.url || DEFAULT_OG_IMAGE;
    const fullImageUrl = imageUrl.startsWith("http")
      ? imageUrl
      : `${process.env.NEXT_PUBLIC_STRAPI_URL}${imageUrl}`;
    const canonicalPath = eventPath(event);
    const description = metaDescription(
      event.description,
      `Discover ${event.title} in ${event.location || "Egypt"}, including dates, venue details and booking information.`,
    );

    return {
      title: `${event.title} - Egypt Event`,
      description,
      keywords: [
        event.title,
        event.eventType,
        event.location || "Egypt",
        "Egypt events",
        "Cairo events",
        "events in Egypt",
      ],
      openGraph: {
        title: `${event.title} | ZoeHoliday`,
        description,
        type: "website",
        url: `${SITE_URL}${canonicalPath}`,
        images: [
          {
            url: fullImageUrl,
            width: 1200,
            height: 630,
            alt: event.title,
          },
        ],
      },
      twitter: {
        card: "summary_large_image",
        title: `${event.title} | ZoeHoliday`,
        description,
        images: [fullImageUrl],
      },
      alternates: {
        canonical: `${SITE_URL}${canonicalPath}`,
      },
    };
  } catch (error) {
    console.error("Error generating event metadata:", error);
    return {
      title: "Egypt Event",
      description: "Discover exciting events in Egypt with zoeholidays.",
      robots: { index: false, follow: false },
    };
  }
}

export default async function EventDetailPage({ params }: Props) {
  await setPageCluster(params);
  const resolvedParams = await params;
  const slug = decodeURIComponent(resolvedParams.slug);

  let data;
  try {
    data = await fetchEventBySlug(slug);
  } catch (error) {
    console.error("Error fetching event:", error);
    notFound();
  }

  if (!data?.data) {
    notFound();
  }

  const event = data.data;

  // Legacy documentId links become the canonical slug URL.
  const canonicalPath = eventPath(event);
  if (canonicalPath !== `/events/${slug}`) {
    permanentRedirect(localPath(canonicalPath));
  }

  const testimonials = await fetchEventTestimonials(event.documentId).catch(() => ({
    data: [],
    meta: { pagination: { total: 0 } },
  }));

  return (
    <div className="min-h-screen bg-background">
      <UnifiedBreadcrumb
        items={[
          { label: "Home", href: "/" },
          { label: "Events", href: "/events" },
          { label: event.title },
        ]}
      />

      <BreadcrumbSchema
        items={[
          { name: "Home", item: "/" },
          { name: "Events", item: "/events" },
          { name: event.title, item: `/events/${slug}` }
        ]}
      />

      <EventSchema
        name={event.title}
        description={event.description || `Join us for ${event.title} in ${event.location}. ${event.eventType} event in Egypt.`}
        startDate={event.startDate}
        endDate={event.endDate}
        location={{
          name: event.venue || event.location || "Egypt",
          address: event.venue || "Egypt",
          city: event.location || "Egypt",
          country: "EG",
        }}
        image={event.featuredImage?.url
          ? event.featuredImage.url.startsWith("http")
            ? event.featuredImage.url
            : `${process.env.NEXT_PUBLIC_STRAPI_URL}${event.featuredImage.url}`
          : undefined}
        price={event.price}
        url={`${SITE_URL}${eventPath(event)}`}
        eventStatus={event.isActive === false ? "EventCancelled" : "EventScheduled"}
      />

      {testimonials?.data && testimonials.data.length > 0 && (
        <ReviewSchema
          itemName={event.title}
          itemType="Service"
          itemUrl={`${SITE_URL}${eventPath(event)}`}
          itemImage={event.featuredImage?.url
            ? event.featuredImage.url.startsWith("http")
              ? event.featuredImage.url
              : `${process.env.NEXT_PUBLIC_STRAPI_URL}${event.featuredImage.url}`
            : undefined}
          reviews={testimonials.data.map((testimonial) => ({
            author:
              testimonial.reviewerName ||
              testimonial.user?.profile?.firstName ||
              testimonial.user?.username ||
              "Anonymous",
            rating: testimonial.rating,
            reviewBody: testimonial.comment,
            datePublished: testimonial.reviewDate || testimonial.createdAt,
            sourceUrl: testimonial.externalReviewUrl,
          }))}
          aggregateRating={{
            ratingValue: Number(testimonials.data.reduce((s, t) => s + t.rating, 0) / testimonials.data.length) || 5,
            reviewCount: testimonials.data.length,
            bestRating: 5,
            worstRating: 1,
          }}
        />
      )}

      <EventDetailContent event={event} initialData={data} />
    </div>
  );
}

export async function generateMetadata(props: Parameters<typeof baseMetadata>[0]): Promise<Metadata> {
  await setPageCluster((props as { params?: Promise<{ cluster?: string }> }).params);
  return clusterSeo(await baseMetadata(props));
}
