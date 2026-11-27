import { Metadata } from "next";
import { cache } from "react";
import { UnifiedBreadcrumb } from "@/components/unified-breadcrumb";
import EventsContent from "./EventsContent";
import BreadcrumbSchema from "@/components/seo/BreadcrumbSchema";
import { fetchEvents } from "@/fetch/events";
import { DEFAULT_OG_IMAGE } from "@/lib/seo-config";
import { setPageCluster } from "@/lib/i18n/request-store";
import { clusterSeo } from "@/lib/i18n/seo";

const pageMetadata: Metadata = {
  title: "Events & Festivals in Egypt",
  description: "Discover upcoming events, festivals, and cultural celebrations in Egypt. Plan your trip around Egypt's vibrant calendar of events with zoeholidays.",
  keywords: ["Egypt events", "Cairo festivals", "Egypt cultural events", "things to do in Egypt", "Egypt calendar", "music festivals Egypt"],
  alternates: {
    canonical: `${process.env.NEXT_PUBLIC_SITE_URL || 'https://zoeholidays.com'}/events`,
  },
  openGraph: {
    title: "Events & Festivals in Egypt | ZoeHoliday",
    description: "Discover upcoming events, festivals, and cultural celebrations in Egypt.",
    type: "website",
    url: `${process.env.NEXT_PUBLIC_SITE_URL || 'https://zoeholidays.com'}/events`,
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "Events in Egypt",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Events & Festivals in Egypt | ZoeHoliday",
    description: "Discover upcoming events, festivals, and cultural celebrations in Egypt.",
    images: [DEFAULT_OG_IMAGE],
    creator: "@zoeholiday",
  },
};

// Revalidate events page every 3 hours (events change more frequently than static content)
// Revalidate events page every 30 minutes
export const revalidate = 1800; // 30 minutes in seconds

/** Active events, shared by the page and its metadata (null when Strapi failed). */
const loadActiveEvents = cache(async () => {
  try {
    return await fetchEvents({
      isActive: true,
      pageSize: 50,
    });
  } catch (error) {
    console.error("Error fetching events:", error);
    return null;
  }
});

export default async function EventsPage({ params: clusterParams }: { params: Promise<{ cluster: string }> }) {
  await setPageCluster(clusterParams);
  const data =
    (await loadActiveEvents()) ?? { data: [], meta: { pagination: { page: 1, pageSize: 50, pageCount: 0, total: 0 } } };

  return (
    <div className="min-h-screen bg-background">
      <UnifiedBreadcrumb
        items={[
          { label: "Home", href: "/" },
          { label: "Events" },
        ]}
      />

      <BreadcrumbSchema
        items={[
          { name: "Home", item: "/" },
          { name: "Events", item: "/events" }
        ]}
      />

      <EventsContent initialData={data} />
    </div>
  );
}

export async function generateMetadata({ params }: { params: Promise<{ cluster: string }> }): Promise<Metadata> {
  await setPageCluster(params);
  const events = await loadActiveEvents();
  // With no upcoming events the page only says "No events found": keep it out
  // of the index until there are some (a Strapi error does not count).
  const empty = events !== null && (events?.data?.length ?? 0) === 0;
  return clusterSeo(
    empty ? { ...pageMetadata, robots: { index: false, follow: true } } : pageMetadata,
    "/events"
  );
}
