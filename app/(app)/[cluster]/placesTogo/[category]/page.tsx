import { Metadata } from "next";
import { categoryRouteNames, guardCategoryRoute, withEntityCanonical } from "@/lib/category-guard";
import { permanentRedirect } from "next/navigation";
import IndexPage from "./components/IndexPage";
import { fetchPlaceToGoCategoriesOneCategory } from "@/fetch/placesToGo";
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
  const data = await fetchPlaceToGoCategoriesOneCategory(category);
  const categoryData = data?.data?.at(-1);

  const names = await categoryRouteNames("placesTogo", resolvedParams.category);
  const title = categoryData?.categoryName
    ? `${categoryData.categoryName} - Places to Go in Egypt`
    : `${names.category} - Places to Go in Egypt`;

  const ogTitle = categoryData?.categoryName
    ? `${categoryData.categoryName} - Places to Go in Egypt | ZoeHoliday`
    : `${names.category} - Places to Go in Egypt | ZoeHoliday`;

  const description = categoryData?.description
    ? categoryData.description.slice(0, 160)
    : `Explore the best places to visit in ${names.category}, Egypt. Discover top attractions, hidden gems, and travel tips with zoeholidays.`;

  return {
    title,
    description,
    openGraph: {
      title: ogTitle,
      description,
      images: categoryData?.image ? [{ url: categoryData.image.url }] : [],
    },
    alternates: {
      canonical: `${process.env.NEXT_PUBLIC_SITE_URL || 'https://zoeholidays.com'}/placesTogo/${resolvedParams.category}`,
    },
  };
}

const PlacesToGoDynamic = async ({ params }: Props) => {
  await setPageCluster(params);
  const resolvedParams = await params;
  // 404 for unknown categories/subcategories, one 308 from legacy names to the slug.
  await guardCategoryRoute("placesTogo", resolvedParams.category);
  const category = decodeURIComponent(resolvedParams.category);
  const data = await fetchPlaceToGoCategoriesOneCategory(category);
  const categoryData = data?.data?.at(-1);

  // Legacy /placesTogo/<categoryName> URLs become the canonical slug URL.
  if (categoryData?.slug && categoryData.slug !== resolvedParams.category) {
    permanentRedirect(localPath(`/placesTogo/${categoryData.slug}`));
  }

  const names = await categoryRouteNames("placesTogo", resolvedParams.category);

  return (
    <div className="flex flex-col min-h-screen">
      <BreadcrumbSchema
        items={[
          { name: "Home", item: "/" },
          { name: "Places To Go", item: "/placesTogo" },
          { name: names.category, item: `/placesTogo/${resolvedParams.category}` }
        ]}
      />

      <IndexPage slug={category} name={names.category} data={data} />
    </div>
  );
};

export default PlacesToGoDynamic;

export async function generateMetadata(props: Parameters<typeof baseMetadata>[0]): Promise<Metadata> {
  await setPageCluster((props as { params?: Promise<{ cluster?: string }> }).params);
  const resolvedParams = await props.params;
  // Before anything streams, so crawlers get a real 404 / 308.
  const route = await guardCategoryRoute("placesTogo", resolvedParams.category);
  return clusterSeo(withEntityCanonical(await baseMetadata(props), route));
}
