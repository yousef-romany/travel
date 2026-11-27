import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { humanizeSlug, resolveCategoryRoute, type CategoryRoute } from "@/lib/blog-route";
import { encodePath } from "@/lib/links";
import { localPath } from "@/lib/i18n/request-store";
import { SITE_URL } from "@/lib/seo-config";

type OkRoute = Extract<CategoryRoute, { status: "ok" }>;

/**
 * For category / subcategory pages: 404 when the category does not exist (or
 * the subcategory is not under it), one permanent redirect from legacy names
 * (/placesTogo/Luxor) to the slug URL. Call in both generateMetadata and the
 * page, after setPageCluster(): metadata is resolved before streaming for
 * crawlers, so they get a real 404 / 308 status.
 * Returns the resolved route, or null when Strapi was unreachable.
 */
export async function guardCategoryRoute(
  section: "inspiration" | "placesTogo",
  categoryParam: string,
  subCategoryParam?: string
): Promise<OkRoute | null> {
  const route = await resolveCategoryRoute(section, categoryParam, subCategoryParam);
  if (route.status === "not-found") notFound();
  if (route.status !== "ok") return null;
  if (route.requestedPath !== route.canonicalPath) {
    permanentRedirect(localPath(encodePath(route.canonicalPath)));
  }
  return route;
}

/** The page's metadata with its canonical built from the CMS entity (not the URL). */
export function withEntityCanonical(meta: Metadata, route: OkRoute | null): Metadata {
  if (!route) return meta;
  return { ...meta, alternates: { ...meta.alternates, canonical: `${SITE_URL}${encodePath(route.canonicalPath)}` } };
}

/**
 * Display names for a category page (CMS names; humanized slugs only when the
 * CMS is unreachable). Shares the cached lookup with guardCategoryRoute.
 */
export async function categoryRouteNames(
  section: "inspiration" | "placesTogo",
  categoryParam: string,
  subCategoryParam?: string
): Promise<{ category: string; subCategory: string }> {
  const route = await resolveCategoryRoute(section, categoryParam, subCategoryParam);
  const ok = route.status === "ok" ? route : null;
  return {
    category: ok?.category.categoryName?.trim() || humanizeSlug(categoryParam),
    subCategory:
      ok?.subCategory?.categoryName?.trim() || (subCategoryParam !== undefined ? humanizeSlug(subCategoryParam) : ""),
  };
}
