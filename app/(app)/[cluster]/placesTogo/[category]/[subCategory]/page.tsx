import { Metadata } from "next";
import { categoryRouteNames, guardCategoryRoute, withEntityCanonical } from "@/lib/category-guard";
import { permanentRedirect } from "next/navigation";
import IndexPageInspireSubCategory from "./components/IndexPageInspireSubCategory";
import { fetchPlaceToOneSubCategory } from "@/fetch/placesToGo";
import { fetchPlaceTestimonials } from "@/fetch/testimonials";
import BreadcrumbSchema from "@/components/seo/BreadcrumbSchema";
import ReviewSchema from "@/components/seo/ReviewSchema";
import { localPath, setPageCluster } from "@/lib/i18n/request-store";
import { clusterSeo } from "@/lib/i18n/seo";

type Props = {
  params: Promise<{ category: string; subCategory: string }>;
};

async function baseMetadata({ params }: Props): Promise<Metadata> {
  const resolvedParams = await params;
  const category = decodeURIComponent(resolvedParams.category);
  const subCategory = decodeURIComponent(resolvedParams.subCategory);

  // Fetch data for metadata
  const data = await fetchPlaceToOneSubCategory(subCategory);
  const subCategoryData = data?.data?.at(-1);

  const names = await categoryRouteNames("placesTogo", resolvedParams.category, resolvedParams.subCategory);
  const title = subCategoryData?.categoryName
    ? `${subCategoryData.categoryName} - ${names.category}`
    : `${names.subCategory} - ${names.category}`;

  const ogTitle = subCategoryData?.categoryName
    ? `${subCategoryData.categoryName} - ${names.category} | ZoeHoliday`
    : `${names.subCategory} - ${names.category} | ZoeHoliday`;

  const description = subCategoryData?.description
    ? subCategoryData.description.slice(0, 160)
    : `Explore ${names.subCategory} in ${names.category}, Egypt. Find the best tours, activities, and travel guides with zoeholidays.`;

  return {
    title,
    description,
    openGraph: {
      title: ogTitle,
      description,
      images: subCategoryData?.image ? [{ url: subCategoryData.image.url }] : [],
    },
    alternates: {
      canonical: `${process.env.NEXT_PUBLIC_SITE_URL || 'https://zoeholidays.com'}/placesTogo/${resolvedParams.category}/${resolvedParams.subCategory}`,
    },
  };
}

const PlacesToGoDynamic = async ({ params }: Props) => {
  await setPageCluster(params);
  const resolvedParams = await params;
  // 404 for unknown categories/subcategories, one 308 from legacy names to the slug.
  await guardCategoryRoute("placesTogo", resolvedParams.category, resolvedParams.subCategory);
  const category = decodeURIComponent(resolvedParams.category);
  const subCategory = decodeURIComponent(resolvedParams.subCategory);
  const data = await fetchPlaceToOneSubCategory(subCategory);
  const place = data?.data?.at(-1);

  // Legacy .../<categoryName>/<categoryName> URLs become the canonical slug
  // URL for this segment; the category segment canonicalises on the next hop.
  if (place?.slug && place.slug !== resolvedParams.subCategory) {
    permanentRedirect(localPath(`/placesTogo/${resolvedParams.category}/${place.slug}`));
  }

  const testimonials = place?.documentId
    ? await fetchPlaceTestimonials(place.documentId).catch(() => ({
        data: [],
        meta: { pagination: { total: 0 } },
      }))
    : { data: [], meta: { pagination: { total: 0 } } };

  const names = await categoryRouteNames("placesTogo", resolvedParams.category, resolvedParams.subCategory);

  return (
    <div className="flex flex-col min-h-screen">
      <BreadcrumbSchema
        items={[
          { name: "Home", item: "/" },
          { name: "Places To Go", item: "/placesTogo" },
          { name: names.category, item: `/placesTogo/${resolvedParams.category}` },
          { name: names.subCategory, item: `/placesTogo/${resolvedParams.category}/${resolvedParams.subCategory}` }
        ]}
      />

      {testimonials?.data && testimonials.data.length > 0 && place?.documentId && (
        <ReviewSchema
          itemName={place.categoryName || names.subCategory}
          itemType="TouristTrip"
          itemUrl={`${process.env.NEXT_PUBLIC_SITE_URL || "https://zoeholidays.com"}/placesTogo/${resolvedParams.category}/${resolvedParams.subCategory}`}
          itemImage={place.image?.url || undefined}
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

      <IndexPageInspireSubCategory
        routes={category}
        slug={subCategory}
        title={names.subCategory}
        categoryName={names.category}
        data={data}
      />
    </div>
  );
};
export default PlacesToGoDynamic;

export async function generateMetadata(props: Parameters<typeof baseMetadata>[0]): Promise<Metadata> {
  await setPageCluster((props as { params?: Promise<{ cluster?: string }> }).params);
  const resolvedParams = await props.params;
  // Before anything streams, so crawlers get a real 404 / 308.
  const route = await guardCategoryRoute("placesTogo", resolvedParams.category, resolvedParams.subCategory);
  return clusterSeo(withEntityCanonical(await baseMetadata(props), route));
}
