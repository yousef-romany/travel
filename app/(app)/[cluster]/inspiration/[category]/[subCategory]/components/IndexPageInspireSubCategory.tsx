import Link from "@/components/ClusterLink";
import { ArrowLeft } from "lucide-react";
import { meta, InspireSubcategories, InspireBlogs } from "@/type/inspiration";
import { getImageUrl } from "@/lib/utils";
import { inspireBlogPath, inspireCategoryPath } from "@/lib/links";
import { getT } from "@/lib/i18n/t";
import PlacesHero from "@/components/places/PlacesHero";
import PlaceCard, { excerpt } from "@/components/places/PlaceCard";
import PlaceTrips from "@/components/places/PlaceTrips";
import FinalCtaSection from "@/components/sections/FinalCtaSection";

/** A Be Inspired topic: photo header + all its stories. */
const IndexPageInspireSubCategory = async ({
  routes,
  slug,
  title,
  categoryName,
  data,
}: {
  routes: string;
  slug: string;
  /** Display name (the URL slug is only a fallback). */
  title?: string;
  categoryName: string;
  data: { data: InspireSubcategories[]; meta: meta };
}) => {
  const t = await getT();
  const area = data?.data?.at(-1);
  const blogs = area?.inspire_blogs || [];
  const heading = title || area?.categoryName || slug;
  const heroImage = area?.image ? getImageUrl(area.image) : "https://res.cloudinary.com/dir8ao2mt/image/upload/v1764619947/Pyramids_Egypt_wobalm.jpg"; // a classic Egypt shot when the CMS has no photo
  const categoryHref = inspireCategoryPath(routes);

  return (
    <>
      <PlacesHero
        size="md"
        image={heroImage}
        imageAlt={heading}
        eyebrow={categoryName}
        title={heading}
        subtitle={excerpt(area?.description, 260)}
        crumbs={[
          { label: "Home", href: "/" },
          { label: "Be Inspired", href: "/inspiration" },
          { label: categoryName, href: categoryHref },
          { label: heading },
        ]}
      />

      <section className="!w-full px-4 py-12 sm:px-6 sm:py-16 md:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-semibold uppercase tracking-[0.22em] text-primary">
              {blogs.length} {blogs.length === 1 ? t("inspire.countOne") : t("inspire.count")}
            </p>
            <Link href={categoryHref} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-primary">
              <ArrowLeft className="h-4 w-4" aria-hidden />
              {t("places.backTo").replace("{name}", categoryName)}
            </Link>
          </div>

          {blogs.length === 0 ? (
            <p className="py-12 text-center text-primary">{t("places.noPlaces")}</p>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
              {blogs.map((item: InspireBlogs) => (
                <PlaceCard
                  key={item.id}
                  href={inspireBlogPath(routes, slug, item)}
                  title={item.title}
                  image={getImageUrl(item.image)}
                  text={excerpt(item.details, 150, item.title)}
                  cta={t("inspire.read")}
                  sizes="(max-width: 768px) 100vw, (max-width: 1440px) 50vw, 33vw"
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <PlaceTrips name={categoryName} />

      <FinalCtaSection
        title={t("inspire.ctaTitle")}
        text={t("inspire.ctaText")}
        image={heroImage || undefined}
      />
    </>
  );
};

export default IndexPageInspireSubCategory;
