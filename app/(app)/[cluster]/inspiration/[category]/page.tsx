import { Metadata } from "next";
import { categoryRouteNames, guardCategoryRoute, withEntityCanonical } from "@/lib/category-guard";
import { permanentRedirect } from "next/navigation";
import IndexPage from "./components/IndexPage";
import { fetchInspirationOneCategory } from "@/fetch/category";
import BreadcrumbSchema from "@/components/seo/BreadcrumbSchema";
import { localPath, setPageCluster } from "@/lib/i18n/request-store";
import { clusterSeo } from "@/lib/i18n/seo";

type Props = {
  params: Promise<{ category: string }>;
};

async function baseMetadata({ params }: Props): Promise<Metadata> {
  const resolvedParams = await params;
  const category = decodeURIComponent(resolvedParams.category);
  // Fetch data for metadata
  const data = await fetchInspirationOneCategory(category);
  const categoryData = data?.data?.at(-1);

  const names = await categoryRouteNames("inspiration", resolvedParams.category);
  const title = categoryData?.categoryName
    ? `${categoryData.categoryName} - Egypt Travel Inspiration`
    : `${names.category} - Egypt Travel Inspiration`;

  const ogTitle = categoryData?.categoryName
    ? `${categoryData.categoryName} - Egypt Travel Inspiration | ZoeHoliday`
    : `${names.category} - Egypt Travel Inspiration | ZoeHoliday`;

  const description = categoryData?.description
    ? categoryData.description.slice(0, 160)
    : `Get inspired for your trip to ${names.category}, Egypt. Discover stories, tips, and cultural insights with zoeholidays.`;

  return {
    title,
    description,
    openGraph: {
      title: ogTitle,
      description,
      images: categoryData?.image ? [{ url: categoryData.image.url }] : [],
    },
    alternates: {
      canonical: `${process.env.NEXT_PUBLIC_SITE_URL || 'https://zoeholidays.com'}/inspiration/${resolvedParams.category}`,
    },
  };
}

const InspirationDynamic = async ({ params }: Props) => {
  await setPageCluster(params);
  const resolvedParams = await params;
  // 404 for unknown categories/subcategories, one 308 from legacy names to the slug.
  await guardCategoryRoute("inspiration", resolvedParams.category);
  const category = decodeURIComponent(resolvedParams.category);
  const data = await fetchInspirationOneCategory(category);
  const categoryData = data?.data?.at(-1);

  // Legacy /inspiration/<categoryName> URLs become the canonical slug URL.
  if (categoryData?.slug && categoryData.slug !== resolvedParams.category) {
    permanentRedirect(localPath(`/inspiration/${categoryData.slug}`));
  }

  const names = await categoryRouteNames("inspiration", resolvedParams.category);

  return (
    <div className="flex flex-col min-h-screen">
      <BreadcrumbSchema
        items={[
          { name: "Home", item: "/" },
          { name: "Inspiration", item: "/inspiration" },
          { name: names.category, item: `/inspiration/${resolvedParams.category}` }
        ]}
      />

      <IndexPage slug={category} name={names.category} data={data} />
    </div>
  );
};
export default InspirationDynamic;

export async function generateMetadata(props: Parameters<typeof baseMetadata>[0]): Promise<Metadata> {
  await setPageCluster((props as { params?: Promise<{ cluster?: string }> }).params);
  const resolvedParams = await props.params;
  // Before anything streams, so crawlers get a real 404 / 308.
  const route = await guardCategoryRoute("inspiration", resolvedParams.category);
  return clusterSeo(withEntityCanonical(await baseMetadata(props), route));
}
