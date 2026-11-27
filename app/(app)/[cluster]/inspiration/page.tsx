import Link from "@/components/ClusterLink";
import PlacesHero from "@/components/places/PlacesHero";
import PlaceCard, { excerpt } from "@/components/places/PlaceCard";
import SectionHeading from "@/components/sections/SectionHeading";
import FinalCtaSection from "@/components/sections/FinalCtaSection";
import { inspireBlogPath, inspireCategoryPath } from "@/lib/links";
import { fetchInspireBlogs, type InspireBlog } from "@/fetch/homepage";
import { getImageUrl } from "@/lib/utils";
import { getT } from "@/lib/i18n/t";
import type { InspirationCategoryData } from "@/type/inspiration";

const FALLBACK_HERO = "https://res.cloudinary.com/dir8ao2mt/image/upload/v1764619947/Pyramids_Egypt_wobalm.jpg";
import type { Metadata } from "next";
import { fetchInspirationCategories } from "@/fetch/category";
import BreadcrumbSchema from "@/components/seo/BreadcrumbSchema";
import { DEFAULT_OG_IMAGE } from "@/lib/seo-config";
import { setPageCluster } from "@/lib/i18n/request-store";
import { clusterSeo } from "@/lib/i18n/seo";

const pageMetadata: Metadata = {
  title: "Egypt Travel Inspiration & Ideas",
  description: "Get inspired for your Egypt adventure! Discover travel stories, cultural insights, historical wonders, and planning tips for exploring the land of pharaohs. Find inspiration for your perfect Egyptian journey.",
  keywords: [
    "Egypt travel inspiration", "Egypt travel ideas", "Egypt stories", "Egyptian culture",
    "travel blog Egypt", "Egypt adventures", "Egypt inspiration", "visit Egypt ideas",
    "Egypt travel tips", "best of Egypt", "Egypt hidden gems"
  ],
  alternates: {
    canonical: `${process.env.NEXT_PUBLIC_SITE_URL || 'https://zoeholidays.com'}/inspiration`,
  },
  openGraph: {
    title: "Egypt Travel Inspiration & Ideas | ZoeHoliday",
    description: "Get inspired for your Egypt adventure! Discover travel stories, cultural insights, and historical wonders.",
    type: "website",
    url: `${process.env.NEXT_PUBLIC_SITE_URL || 'https://zoeholidays.com'}/inspiration`,
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "Egypt Travel Inspiration",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Egypt Travel Inspiration & Ideas | ZoeHoliday",
    description: "Get inspired for your Egypt adventure! Discover travel stories, cultural insights, and historical wonders.",
    images: [DEFAULT_OG_IMAGE],
    creator: "@zoeholiday",
  },
};

// Revalidate inspiration page every 4 hours (content changes less frequently)
// Revalidate inspiration page every 30 minutes
export const revalidate = 1800; // 30 minutes in seconds

const InspirationPage = async ({ params: clusterParams }: { params: Promise<{ cluster: string }> }) => {
  await setPageCluster(clusterParams);
  let data;
  try {
    data = await fetchInspirationCategories();
  } catch (error) {
    console.error("Error fetching inspiration categories:", error);
    data = { data: [], meta: { pagination: { page: 1, pageSize: 25, pageCount: 0, total: 0 } } };
  }

  const t = await getT();
  const categories = (data?.data || []) as unknown as InspirationCategoryData[];
  // Latest stories with their images and parent theme / topic (for links).
  let stories: InspireBlog[] = [];
  try {
    stories = (await fetchInspireBlogs(12)).data || [];
  } catch {}
  const storyHref = (b: InspireBlog) => {
    const sub = b.inspire_subcategories?.at(-1);
    const cat = sub?.inspire_category ?? b.inspire_category;
    return sub && cat ? inspireBlogPath(cat, sub, b) : cat ? inspireCategoryPath(cat) : "/inspiration";
  };
  // A theme's own photo, else a classic Egypt shot (story images can be maps or charts).
  const heroImage =
    categories.map((c) => (c.image ? getImageUrl(c.image) : "")).find((u) => u && !u.startsWith("/placeholder")) || FALLBACK_HERO;

  return (
    <>
      <BreadcrumbSchema
        items={[
          { name: "Home", item: "/" },
          { name: "Inspiration", item: "/inspiration" }
        ]}
      />

      <PlacesHero
        image={heroImage}
        eyebrow={t("inspire.eyebrow")}
        title={t("inspire.title")}
        subtitle={t("inspire.subtitle")}
        crumbs={[{ label: "Home", href: "/" }, { label: "Be Inspired" }]}
      >
        {categories.length > 0 && (
          <div className="mt-7 flex flex-wrap gap-2">
            {categories.map((c) => (
              <Link
                key={c.id}
                href={inspireCategoryPath(c as never)}
                className="rounded-full border border-primary/40 bg-black/30 px-4 py-1.5 text-sm font-medium text-primary backdrop-blur-sm transition-colors hover:bg-primary/15"
              >
                {c.categoryName}
              </Link>
            ))}
          </div>
        )}
      </PlacesHero>

      {/* Latest stories first: what people come here to read */}
      {stories.length > 0 && (
        <section className="!w-full px-4 py-16 sm:px-6 sm:py-20 md:px-8">
          <div className="mx-auto max-w-7xl">
            <SectionHeading eyebrow={t("inspire.eyebrow")} title={t("inspire.latest")} />
            <div className="flex flex-wrap justify-center gap-6 lg:gap-8">
              {stories.map((b) => {
                const sub = b.inspire_subcategories?.at(-1);
                return (
                  <PlaceCard
                    key={b.id}
                    href={storyHref(b)}
                    title={b.title}
                    image={b.image ? getImageUrl(b.image) : null}
                    text={excerpt(b.details, 150, b.title)}
                    meta={sub?.categoryName || b.inspire_category?.categoryName}
                    cta={t("inspire.read")}
                    className="w-full md:w-[calc(50%-12px)] lg:w-[calc(33.333%-22px)]"
                  />
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Themes: only worth a grid when there is more than one */}
      {categories.length > 1 && (
        <section className="!w-full bg-secondary/30 px-4 py-16 sm:px-6 sm:py-20 md:px-8">
          <div className="mx-auto max-w-7xl">
            <SectionHeading eyebrow={t("inspire.eyebrow")} title={t("inspire.gridTitle")} />
            <div className="flex flex-wrap justify-center gap-5 md:gap-6 lg:gap-8">
              {categories.map((c) => {
                const count = c.inspire_blogs?.length || 0;
                return (
                  <div key={c.id} id={`theme-${c.id}`} className="w-full scroll-mt-28 md:w-[calc(50%-12px)] lg:w-[calc(33.333%-22px)]">
                    <PlaceCard
                      variant="tall"
                      href={inspireCategoryPath(c as never)}
                      title={c.categoryName}
                      image={c.image ? getImageUrl(c.image) : heroImage}
                      text={excerpt(c.description, 140)}
                      meta={count > 0 ? `${count} ${count === 1 ? t("inspire.countOne") : t("inspire.count")}` : undefined}
                      cta={t("inspire.read")}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      <FinalCtaSection title={t("inspire.ctaTitle")} text={t("inspire.ctaText")} />
    </>
  );
};

export default InspirationPage;

export async function generateMetadata({ params }: { params: Promise<{ cluster: string }> }): Promise<Metadata> {
  await setPageCluster(params);
  return clusterSeo(pageMetadata, "/inspiration");
}
