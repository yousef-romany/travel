import { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import IndexPagePlaceToGoBlog from "./components/IndexPagePlaceToGoBlog";
import { absoluteMediaUrl, blogRouteNames, plainExcerpt, requestedBlogPath, resolveBlogRoute } from "@/lib/blog-route";
import { encodePath, placeCategoryPath, placeSubCategoryPath } from "@/lib/links";
import { DEFAULT_OG_IMAGE, metaDescription, SITE_URL } from "@/lib/seo-config";
import BreadcrumbSchema from "@/components/seo/BreadcrumbSchema";
import ArticleSchema from "@/components/seo/ArticleSchema";
import { localPath, setPageCluster } from "@/lib/i18n/request-store";
import { canonicalPathFor, clusterSeo } from "@/lib/i18n/seo";

type Props = {
  params: Promise<{
    category: string;
    subCategory: string;
    "place-blog": string;
  }>;
};

/** Title, meta description and absolute image of the article, from the CMS (never the URL slugs). */
function articleSeo(
  names: ReturnType<typeof blogRouteNames>,
  blogData: { description?: string | null; details?: string | null; image?: unknown; [key: string]: unknown } | null | undefined
) {
  return {
    title: names.blog.toLowerCase().includes(names.category.toLowerCase()) ? names.blog : `${names.blog}, ${names.category}`,
    description: metaDescription(
      blogData?.description || plainExcerpt(blogData?.details),
      `${names.blog} in ${names.category}, Egypt: what to see, tips and tours from ZoeHoliday's local experts.`
    ),
    image: absoluteMediaUrl(blogData?.image) || DEFAULT_OG_IMAGE,
  };
}

async function baseMetadata({ params }: Props): Promise<Metadata> {
  const resolvedParams = await params;

  const route = await resolveBlogRoute(
    "placesTogo",
    resolvedParams.category,
    resolvedParams.subCategory,
    resolvedParams["place-blog"]
  );
  // Thrown here (not only in the page) because metadata is resolved before
  // the response starts streaming for crawlers, so they get a real 404 / 308
  // instead of a 200 with a noindex tag or a meta refresh.
  if (route.status === "not-found") notFound();
  if (
    route.status === "ok" &&
    requestedBlogPath(
      "placesTogo",
      resolvedParams.category,
      resolvedParams.subCategory,
      resolvedParams["place-blog"]
    ) !== route.canonicalPath
  ) {
    permanentRedirect(localPath(encodePath(route.canonicalPath)));
  }
  const blogData = route.blog;
  const names = blogRouteNames(route, resolvedParams.category, resolvedParams.subCategory, resolvedParams["place-blog"]);
  const seo = articleSeo(names, blogData);
  const title = seo.title;
  const shareTitle = `${seo.title} | ZoeHoliday`;
  const description = seo.description;
  const category = names.category;
  const subCategory = names.subCategory;
  const blogTitle = names.blog;

  return {
    title,
    description,
    keywords: [
      blogData?.title || blogTitle,
      subCategory,
      category,
      "Egypt travel",
      "travel guide",
      "places to visit",
      "tourism Egypt",
    ],
    openGraph: {
      title: shareTitle,
      description,
      type: "article",
      images: [{ url: seo.image }],
      publishedTime: blogData?.createdAt,
      modifiedTime: blogData?.updatedAt,
      authors: ["ZoeHoliday"],
    },
    twitter: {
      card: "summary_large_image",
      title: shareTitle,
      description,
      images: [seo.image],
    },
    alternates: {
      // Built from the CMS entities, never from the requested URL.
      canonical:
        route.status === "ok"
          ? `${SITE_URL}${encodePath(route.canonicalPath)}`
          : `${SITE_URL}/placesTogo/${resolvedParams.category}/${resolvedParams.subCategory}/${resolvedParams["place-blog"]}`,
    },
  };
}

const PlaceToGoBlogDynamic = async ({ params }: Props) => {
  await setPageCluster(params);
  const resolvedParams = await params;
  const category = decodeURIComponent(resolvedParams.category);
  const subCategory = decodeURIComponent(resolvedParams.subCategory);

  const route = await resolveBlogRoute(
    "placesTogo",
    resolvedParams.category,
    resolvedParams.subCategory,
    resolvedParams["place-blog"]
  );

  // The place must be listed under this category/subcategory; any other
  // parent path is not a real page.
  if (route.status === "not-found") notFound();

  // Legacy URLs (title or category names instead of slugs) become the
  // canonical slug URL in a single permanent redirect.
  if (
    route.status === "ok" &&
    requestedBlogPath(
      "placesTogo",
      resolvedParams.category,
      resolvedParams.subCategory,
      resolvedParams["place-blog"]
    ) !== route.canonicalPath
  ) {
    permanentRedirect(localPath(encodePath(route.canonicalPath)));
  }

  const data = route.data;
  const blogData = route.blog;
  const categoryHref =
    route.status === "ok"
      ? encodePath(placeCategoryPath(route.category))
      : `/placesTogo/${resolvedParams.category}`;
  const subCategoryHref =
    route.status === "ok"
      ? encodePath(placeSubCategoryPath(route.category, route.subCategory))
      : `/placesTogo/${resolvedParams.category}/${resolvedParams.subCategory}`;
  const blogHref =
    route.status === "ok"
      ? encodePath(route.canonicalPath)
      : `/placesTogo/${resolvedParams.category}/${resolvedParams.subCategory}/${resolvedParams["place-blog"]}`;
  const names = blogRouteNames(route, resolvedParams.category, resolvedParams.subCategory, resolvedParams["place-blog"]);
  const seo = articleSeo(names, blogData);
  // Structured-data URLs follow the canonical (/de/... only when translated).
  const [schemaHome, schemaSection, schemaCategory, schemaSubCategory, schemaBlog] = await Promise.all([
    canonicalPathFor("/"),
    canonicalPathFor("/placesTogo"),
    canonicalPathFor(categoryHref),
    canonicalPathFor(subCategoryHref),
    canonicalPathFor(blogHref),
  ]);

  return (
    <div className="flex flex-col min-h-screen">
      {/* Article Schema for SEO */}
      {blogData && (
        <ArticleSchema
          headline={names.blog}
          description={seo.description}
          image={seo.image}
          datePublished={blogData.createdAt || new Date().toISOString()}
          dateModified={blogData.updatedAt || blogData.createdAt || new Date().toISOString()}
          authorName="ZoeHoliday Editorial Team"
          url={schemaBlog}
          aboutId={`${SITE_URL}${schemaBlog}#place`}
          keywords={[
            names.blog,
            names.subCategory,
            names.category,
            "Egypt",
            "travel guide",
          ]}
        />
      )}

      <BreadcrumbSchema
        items={[
          { name: "Home", item: schemaHome },
          { name: "Places To Go", item: schemaSection },
          { name: names.category, item: schemaCategory },
          { name: names.subCategory, item: schemaSubCategory },
          { name: names.blog, item: schemaBlog }
        ]}
      />

      <IndexPagePlaceToGoBlog
        data={data}
        names={names}
        categoryHref={categoryHref}
        subCategoryHref={subCategoryHref}
        categorySlug={(route.status === "ok" && (route.category.slug as string)) || category}
        subCategorySlug={(route.status === "ok" && (route.subCategory.slug as string)) || subCategory}
        pageUrl={`${SITE_URL}${schemaBlog}`}
        description={seo.description}
      />
    </div>
  );
};
export default PlaceToGoBlogDynamic;

export async function generateMetadata(props: Parameters<typeof baseMetadata>[0]): Promise<Metadata> {
  await setPageCluster((props as { params?: Promise<{ cluster?: string }> }).params);
  return clusterSeo(await baseMetadata(props));
}
