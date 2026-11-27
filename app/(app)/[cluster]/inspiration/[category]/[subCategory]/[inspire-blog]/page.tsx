import { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import IndexPageInspireBlog from "./components/IndexPageInspireBlog";
import { absoluteMediaUrl, blogRouteNames, plainExcerpt, requestedBlogPath, resolveBlogRoute } from "@/lib/blog-route";
import { encodePath, inspireCategoryPath, inspireSubCategoryPath } from "@/lib/links";
import { DEFAULT_OG_IMAGE, metaDescription, SITE_URL } from "@/lib/seo-config";
import BreadcrumbSchema from "@/components/seo/BreadcrumbSchema";
import ArticleSchema from "@/components/seo/ArticleSchema";
import { localPath, setPageCluster } from "@/lib/i18n/request-store";
import { canonicalPathFor, clusterSeo } from "@/lib/i18n/seo";

type Props = {
  params: Promise<{
    category: string;
    subCategory: string;
    "inspire-blog": string;
  }>;
};

/** Title, meta description and absolute image of the article, from the CMS (never the URL slugs). */
function articleSeo(
  names: ReturnType<typeof blogRouteNames>,
  blogData: { description?: string | null; details?: string | null; image?: unknown; [key: string]: unknown } | null | undefined
) {
  return {
    title: names.blog,
    description: metaDescription(
      blogData?.description || plainExcerpt(blogData?.details),
      `${names.blog}: ${names.subCategory} travel inspiration for ${names.category} from ZoeHoliday's local Egypt experts.`
    ),
    image: absoluteMediaUrl(blogData?.image) || DEFAULT_OG_IMAGE,
  };
}

async function baseMetadata({ params }: Props): Promise<Metadata> {
  const resolvedParams = await params;

  const route = await resolveBlogRoute(
    "inspiration",
    resolvedParams.category,
    resolvedParams.subCategory,
    resolvedParams["inspire-blog"]
  );
  // Thrown here (not only in the page) because metadata is resolved before
  // the response starts streaming for crawlers, so they get a real 404 / 308
  // instead of a 200 with a noindex tag or a meta refresh.
  if (route.status === "not-found") notFound();
  if (
    route.status === "ok" &&
    requestedBlogPath(
      "inspiration",
      resolvedParams.category,
      resolvedParams.subCategory,
      resolvedParams["inspire-blog"]
    ) !== route.canonicalPath
  ) {
    permanentRedirect(localPath(encodePath(route.canonicalPath)));
  }
  const blogData = route.blog;
  const names = blogRouteNames(route, resolvedParams.category, resolvedParams.subCategory, resolvedParams["inspire-blog"]);
  const seo = articleSeo(names, blogData);
  const title = seo.title;
  const ogTitle = `${seo.title} | ZoeHoliday`;
  const description = seo.description;

  return {
    title,
    description,
    openGraph: {
      title: ogTitle,
      description,
      type: "article",
      images: [{ url: seo.image }],
      publishedTime: blogData?.createdAt,
      modifiedTime: blogData?.updatedAt,
      authors: ["ZoeHoliday"],
    },
    alternates: {
      // Built from the CMS entities, never from the requested URL.
      canonical:
        route.status === "ok"
          ? `${SITE_URL}${encodePath(route.canonicalPath)}`
          : `${SITE_URL}/inspiration/${resolvedParams.category}/${resolvedParams.subCategory}/${resolvedParams["inspire-blog"]}`,
    },
  };
}

const InspirationDynamic = async ({ params }: Props) => {
  await setPageCluster(params);
  const resolvedParams = await params;
  const category = decodeURIComponent(resolvedParams.category);
  const subCategory = decodeURIComponent(resolvedParams.subCategory);
  const route = await resolveBlogRoute(
    "inspiration",
    resolvedParams.category,
    resolvedParams.subCategory,
    resolvedParams["inspire-blog"]
  );

  // The blog must be listed under this category/subcategory; any other
  // parent path is not a real page.
  if (route.status === "not-found") notFound();

  // Legacy URLs (title or category names instead of slugs) become the
  // canonical slug URL in a single permanent redirect.
  if (
    route.status === "ok" &&
    requestedBlogPath(
      "inspiration",
      resolvedParams.category,
      resolvedParams.subCategory,
      resolvedParams["inspire-blog"]
    ) !== route.canonicalPath
  ) {
    permanentRedirect(localPath(encodePath(route.canonicalPath)));
  }

  const data = route.data;
  const blogData = route.blog;
  const categoryHref =
    route.status === "ok"
      ? encodePath(inspireCategoryPath(route.category))
      : `/inspiration/${resolvedParams.category}`;
  const subCategoryHref =
    route.status === "ok"
      ? encodePath(inspireSubCategoryPath(route.category, route.subCategory))
      : `/inspiration/${resolvedParams.category}/${resolvedParams.subCategory}`;
  const blogHref =
    route.status === "ok"
      ? encodePath(route.canonicalPath)
      : `/inspiration/${resolvedParams.category}/${resolvedParams.subCategory}/${resolvedParams["inspire-blog"]}`;
  const names = blogRouteNames(route, resolvedParams.category, resolvedParams.subCategory, resolvedParams["inspire-blog"]);
  const seo = articleSeo(names, blogData);
  // Structured-data URLs follow the canonical (/de/... only when translated).
  const [schemaHome, schemaSection, schemaCategory, schemaSubCategory, schemaBlog] = await Promise.all([
    canonicalPathFor("/"),
    canonicalPathFor("/inspiration"),
    canonicalPathFor(categoryHref),
    canonicalPathFor(subCategoryHref),
    canonicalPathFor(blogHref),
  ]);

  return (
    <div className="flex flex-col min-h-screen">
      <BreadcrumbSchema
        items={[
          { name: "Home", item: schemaHome },
          { name: "Inspiration", item: schemaSection },
          { name: names.category, item: schemaCategory },
          { name: names.subCategory, item: schemaSubCategory },
          { name: names.blog, item: schemaBlog }
        ]}
      />

      {blogData && (
        <ArticleSchema
          headline={names.blog}
          description={seo.description}
          image={seo.image}
          datePublished={blogData.createdAt || new Date().toISOString()}
          dateModified={blogData.updatedAt || blogData.createdAt || new Date().toISOString()}
          url={schemaBlog}
          keywords={[names.category, names.subCategory, "Egypt travel", "inspiration"]}
        />
      )}

      <IndexPageInspireBlog
        data={data}
        names={names}
        categoryHref={categoryHref}
        subCategoryHref={subCategoryHref}
        categorySlug={(route.status === "ok" && (route.category.slug as string)) || category}
        subCategorySlug={(route.status === "ok" && (route.subCategory.slug as string)) || subCategory}
      />
    </div>
  );
};
export default InspirationDynamic;

export async function generateMetadata(props: Parameters<typeof baseMetadata>[0]): Promise<Metadata> {
  await setPageCluster((props as { params?: Promise<{ cluster?: string }> }).params);
  return clusterSeo(await baseMetadata(props));
}
