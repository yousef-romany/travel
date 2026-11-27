import { Metadata } from "next";
import { categoryRouteNames, guardCategoryRoute, withEntityCanonical } from "@/lib/category-guard";
import { permanentRedirect } from "next/navigation";
import IndexPageInspireSubCategory from "./components/IndexPageInspireSubCategory";
import { fetchInspirationOneSubCategory } from "@/fetch/category";
import BreadcrumbSchema from "@/components/seo/BreadcrumbSchema";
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
  const data = await fetchInspirationOneSubCategory(subCategory);
  const subCategoryData = data?.data?.at(-1);

  const names = await categoryRouteNames("inspiration", resolvedParams.category, resolvedParams.subCategory);
  const title = subCategoryData?.categoryName
    ? `${subCategoryData.categoryName} - ${names.category} Inspiration`
    : `${names.subCategory} - ${names.category} Inspiration`;

  const ogTitle = subCategoryData?.categoryName
    ? `${subCategoryData.categoryName} - ${names.category} Inspiration | ZoeHoliday`
    : `${names.subCategory} - ${names.category} Inspiration | ZoeHoliday`;

  const description = subCategoryData?.description
    ? subCategoryData.description.slice(0, 160)
    : `Explore ${names.subCategory} stories in ${names.category}, Egypt. Get inspired for your next adventure with zoeholidays.`;

  return {
    title,
    description,
    openGraph: {
      title: ogTitle,
      description,
      images: subCategoryData?.image ? [{ url: subCategoryData.image.url }] : [],
    },
    alternates: {
      canonical: `${process.env.NEXT_PUBLIC_SITE_URL || 'https://zoeholidays.com'}/inspiration/${resolvedParams.category}/${resolvedParams.subCategory}`,
    },
  };
}

const InspirationDynamic = async ({ params }: Props) => {
  await setPageCluster(params);
  const resolvedParams = await params;
  // 404 for unknown categories/subcategories, one 308 from legacy names to the slug.
  await guardCategoryRoute("inspiration", resolvedParams.category, resolvedParams.subCategory);
  const category = decodeURIComponent(resolvedParams.category);
  const subCategory = decodeURIComponent(resolvedParams.subCategory);
  const data = await fetchInspirationOneSubCategory(subCategory);
  const inspireSubCategory = data?.data?.at(-1);

  // Canonicalise this segment; the category segment canonicalises on its hop.
  if (
    inspireSubCategory?.slug &&
    inspireSubCategory.slug !== resolvedParams.subCategory
  ) {
    permanentRedirect(localPath(`/inspiration/${resolvedParams.category}/${inspireSubCategory.slug}`));
  }

  const names = await categoryRouteNames("inspiration", resolvedParams.category, resolvedParams.subCategory);

  return (
    <div className="flex flex-col min-h-screen">
      <BreadcrumbSchema
        items={[
          { name: "Home", item: "/" },
          { name: "Inspiration", item: "/inspiration" },
          { name: names.category, item: `/inspiration/${resolvedParams.category}` },
          { name: names.subCategory, item: `/inspiration/${resolvedParams.category}/${resolvedParams.subCategory}` }
        ]}
      />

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
export default InspirationDynamic;

export async function generateMetadata(props: Parameters<typeof baseMetadata>[0]): Promise<Metadata> {
  await setPageCluster((props as { params?: Promise<{ cluster?: string }> }).params);
  const resolvedParams = await props.params;
  // Before anything streams, so crawlers get a real 404 / 308.
  const route = await guardCategoryRoute("inspiration", resolvedParams.category, resolvedParams.subCategory);
  return clusterSeo(withEntityCanonical(await baseMetadata(props), route));
}
