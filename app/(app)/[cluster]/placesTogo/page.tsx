import PlacesHero from "@/components/places/PlacesHero";
import PlaceCard, { excerpt } from "@/components/places/PlaceCard";
import SectionHeading from "@/components/sections/SectionHeading";
import FinalCtaSection from "@/components/sections/FinalCtaSection";
import { placeCategoryPath } from "@/lib/links";
import { getImageUrl } from "@/lib/utils";
import { getT } from "@/lib/i18n/t";
import type { PlacesToGoCategoryData } from "@/type/placesToGo";
import type { Metadata } from "next";
import { fetchPlaceToGoCategories } from "@/fetch/placesToGo";
import BreadcrumbSchema from "@/components/seo/BreadcrumbSchema";
import { DEFAULT_OG_IMAGE, SITE_URL } from "@/lib/seo-config";
import { setPageCluster } from "@/lib/i18n/request-store";
import { clusterSeo } from "@/lib/i18n/seo";

const OG_IMAGE = DEFAULT_OG_IMAGE;
const HERO_IMAGE =
  "https://res.cloudinary.com/dir8ao2mt/image/upload/v1738112213/young-tourist-wearing-blue-turban-standing-near-great-sphinx-giza-cairo-egypt_1_sjvfoh.jpg";

const pageMetadata: Metadata = {
  title: "Egypt Destinations & Places to Visit",
  description: "Explore the most iconic destinations across Egypt. From the ancient pyramids of Giza to the temples of Luxor, discover the best places to visit in Egypt with ZoeHoliday travel guides.",
  keywords: [
    "Egypt destinations", "places to visit in Egypt", "Cairo attractions", "Luxor temples",
    "Aswan landmarks", "Alexandria Egypt", "Red Sea resorts", "Egyptian monuments",
    "Egypt tourist spots", "best places in Egypt", "Egypt sightseeing", "historical places Egypt",
    "Egypt travel guide", "Egypt landmarks", "ancient Egypt sites"
  ],
  authors: [{ name: "ZoeHoliday" }],
  alternates: {
    canonical: `${SITE_URL}/placesTogo`,
  },
  openGraph: {
    title: "Egypt Destinations & Places to Visit | ZoeHoliday",
    description: "Explore the most iconic destinations across Egypt. From the ancient pyramids to beautiful beaches, discover the best places to visit.",
    type: "website",
    url: `${SITE_URL}/placesTogo`,
    siteName: "ZoeHoliday",
    locale: "en_US",
    images: [
      {
        url: OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "Egypt Destinations - Pyramids, Temples, Museums & Historical Sites",
        type: "image/jpeg",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Egypt Destinations & Places to Visit | ZoeHoliday",
    description: "Explore the most iconic destinations across Egypt. From the ancient pyramids to beautiful beaches, discover the best places to visit.",
    images: [OG_IMAGE],
    creator: "@zoeholiday",
    site: "@zoeholiday",
  },
};

// Revalidate every 30 minutes
export const revalidate = 1800; // 30 minutes in seconds

const PlacesToGoPage = async ({ params: clusterParams }: { params: Promise<{ cluster: string }> }) => {
  await setPageCluster(clusterParams);
  let data;
  try {
    data = await fetchPlaceToGoCategories();
  } catch (error) {
    console.error("Error fetching place to go categories:", error);
    // Return empty data structure for build time
    data = { data: [], meta: { pagination: { page: 1, pageSize: 25, pageCount: 0, total: 0 } } };
  }

  const t = await getT();
  const categories = (data?.data || []) as unknown as PlacesToGoCategoryData[];

  return (
    <>
      <BreadcrumbSchema
        items={[
          { name: "Home", item: "/" },
          { name: "Places To Go", item: "/placesTogo" }
        ]}
      />

      <PlacesHero
        image={HERO_IMAGE}
        eyebrow={t("places.eyebrow")}
        title={t("places.title")}
        subtitle={t("places.subtitle")}
        crumbs={[{ label: "Home", href: "/" }, { label: "Places To Go" }]}
      >
        {/* Quick jump to a destination */}
        <div className="mt-7 flex flex-wrap gap-2">
          {categories.map((c) => (
            <a
              key={c.id}
              href={`#dest-${c.id}`}
              className="rounded-full border border-primary/40 bg-black/30 px-4 py-1.5 text-sm font-medium text-primary backdrop-blur-sm transition-colors hover:bg-primary/15"
            >
              {c.categoryName}
            </a>
          ))}
        </div>
      </PlacesHero>

      <section className="!w-full px-4 py-16 sm:px-6 sm:py-24 md:px-8">
        <div className="mx-auto max-w-7xl">
          <SectionHeading eyebrow={t("places.eyebrow")} title={t("places.gridTitle")} />
          <div className="flex flex-wrap justify-center gap-5 md:gap-6 lg:gap-8">
            {categories.map((c) => {
              const count = c.place_to_go_blogs?.length || 0;
              return (
                <div key={c.id} id={`dest-${c.id}`} className="w-full scroll-mt-28 md:w-[calc(50%-12px)] lg:w-[calc(33.333%-22px)]">
                  <PlaceCard
                    variant="tall"
                    href={placeCategoryPath(c as never)}
                    title={c.categoryName}
                    image={getImageUrl(c.image)}
                    text={excerpt(c.description, 140)}
                    meta={count > 0 ? `${count} ${count === 1 ? t("places.countOne") : t("places.count")}` : undefined}
                    cta={t("places.explore")}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <FinalCtaSection />
    </>
  );
};

export default PlacesToGoPage;

export async function generateMetadata({ params }: { params: Promise<{ cluster: string }> }): Promise<Metadata> {
  await setPageCluster(params);
  return clusterSeo(pageMetadata, "/placesTogo");
}
