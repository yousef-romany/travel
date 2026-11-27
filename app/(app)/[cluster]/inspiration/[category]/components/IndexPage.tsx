import Link from "@/components/ClusterLink";
import { ArrowRight } from "lucide-react";
import { inspireBlogPath, inspireSubCategoryPath } from "@/lib/links";
import type { InspirationCategory, InspireSubcategories, InspireBlogs } from "@/type/inspiration";
import { getImageUrl } from "@/lib/utils";
import { getT } from "@/lib/i18n/t";
import PlacesHero from "@/components/places/PlacesHero";
import PlaceCard, { excerpt } from "@/components/places/PlaceCard";
import PlaceTrips from "@/components/places/PlaceTrips";
import FinalCtaSection from "@/components/sections/FinalCtaSection";

/**
 * A Be Inspired theme: photo header, a jump list of its topics, then one
 * swipeable row of stories per topic, related trips and a CTA.
 */
const IndexPage = async ({ slug, name, data }: { slug: string; name: string; data: InspirationCategory }) => {
  const t = await getT();
  const category = data?.data?.at(-1);
  const title = category?.categoryName || name;
  const areas = (category?.inspire_subcategories || []).filter(
    (a: InspireSubcategories) => (a.inspire_blogs?.length ?? 0) > 0
  );
    const heroImage = category?.image ? getImageUrl(category.image) : "https://res.cloudinary.com/dir8ao2mt/image/upload/v1764619947/Pyramids_Egypt_wobalm.jpg"; // a classic Egypt shot when the CMS has no photo

  return (
    <>
      <PlacesHero
        image={heroImage}
        imageAlt={title}
        eyebrow={t("inspire.discover")}
        title={title}
        subtitle={excerpt(category?.description, 260)}
        crumbs={[{ label: "Home", href: "/" }, { label: "Be Inspired", href: "/inspiration" }, { label: title }]}
      >
        {areas.length > 1 && (
          <div className="mt-7 flex flex-wrap gap-2">
            {areas.map((a) => (
              <a
                key={a.id}
                href={`#theme-area-${a.id}`}
                className="rounded-full border border-primary/40 bg-black/30 px-4 py-1.5 text-sm font-medium text-primary backdrop-blur-sm transition-colors hover:bg-primary/15"
              >
                {a.categoryName}
              </a>
            ))}
          </div>
        )}
      </PlacesHero>

      <div className="!w-full space-y-16 px-4 py-14 sm:px-6 sm:py-20 md:space-y-20 md:px-8">
        {areas.length === 0 && <p className="text-center text-primary">{t("places.noPlaces")}</p>}

        {areas.map((area) => {
          const blogs = area.inspire_blogs || [];
          const areaHref = inspireSubCategoryPath(slug, area);
          return (
            <section key={area.id} id={`theme-area-${area.id}`} className="mx-auto max-w-7xl scroll-mt-28">
              <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2 sm:mb-8">
                <div>
                  <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.22em] text-primary">
                    {blogs.length} {blogs.length === 1 ? t("inspire.countOne") : t("inspire.count")}
                  </span>
                  <h2 data-season-accent="heading" className="text-2xl font-bold text-primary sm:text-3xl md:text-4xl">
                    <Link href={areaHref} className="[font-family:inherit] transition-colors hover:text-primary">
                      {area.categoryName}
                    </Link>
                  </h2>
                </div>
                <Link href={areaHref} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
                  {t("places.viewAll")}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </div>

              {/* Swipe on phones; a 3-up row that scrolls sideways when an area has more */}
              <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 scrollbar-hide md:mx-0 md:gap-6 md:px-0">
                {blogs.map((blog: InspireBlogs) => (
                  <PlaceCard
                    key={blog.id}
                    href={inspireBlogPath(slug, area, blog)}
                    title={blog.title}
                    image={getImageUrl(blog.image)}
                    text={excerpt(blog.details, 130, blog.title)}
                    cta={t("inspire.read")}
                    className="w-[82%] shrink-0 snap-start md:w-[calc(50%-12px)] lg:w-[calc(33.333%-16px)]"
                  />
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <PlaceTrips name={title} />

      <FinalCtaSection title={t("inspire.ctaTitle")} text={t("inspire.ctaText")} image={heroImage || undefined} />
    </>
  );
};

export default IndexPage;
