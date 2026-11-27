import { cache } from "react";
import {
  fetchInspirationOneBlog,
  fetchInspirationOneCategory,
} from "@/fetch/category";
import {
  fetchPlaceToGoCategoriesOneCategory,
  fetchPlaceToGoOneBlog,
} from "@/fetch/placesToGo";
import {
  inspireBlogPath,
  inspireCategoryPath,
  inspireSubCategoryPath,
  placeBlogPath,
  placeCategoryPath,
  placeSubCategoryPath,
} from "@/lib/links";

/**
 * Resolves a /<section>/<category>/<subCategory>/<blog> URL against the CMS.
 *
 * The blog is looked up by its own slug, so without this check any parent
 * path (e.g. /inspiration/foo/bar/<real-blog>) rendered the article with
 * a self-referencing canonical. Here the blog must be listed under the
 * requested subcategory of the requested category, and the canonical path
 * is built from the CMS entities instead of the URL.
 */

type Section = "inspiration" | "placesTogo";

type Entity = {
  documentId?: string;
  slug?: string | null;
  categoryName?: string | null;
  title?: string | null;
  [key: string]: any;
};

export type BlogRoute =
  /** Blog, category and subcategory all match: render, canonicalise to `canonicalPath`. */
  | { status: "ok"; data: any; blog: Entity; category: Entity; subCategory: Entity; canonicalPath: string }
  /** The URL does not point at a real article. */
  | { status: "not-found" }
  /** The CMS could not be reached; render what we have without validating. */
  | { status: "unavailable"; data: any; blog: Entity | null };

const SECTIONS = {
  inspiration: {
    fetchBlog: fetchInspirationOneBlog,
    fetchCategory: fetchInspirationOneCategory,
    subKey: "inspire_subcategories",
    blogKey: "inspire_blogs",
    path: inspireBlogPath,
  },
  placesTogo: {
    fetchBlog: fetchPlaceToGoOneBlog,
    fetchCategory: fetchPlaceToGoCategoriesOneCategory,
    subKey: "place_to_go_subcategories",
    blogKey: "place_to_go_blogs",
    path: placeBlogPath,
  },
} as const;

export function safeDecode(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

const matches = (entity: Entity, segment: string) =>
  [entity.slug, entity.categoryName, entity.documentId].some(
    (value) => typeof value === "string" && value.trim() === segment
  );

/** Deduplicated per request (generateMetadata and the page share one lookup). */
export const resolveBlogRoute = cache(
  async (section: Section, categoryParam: string, subCategoryParam: string, blogParam: string): Promise<BlogRoute> => {
    const config = SECTIONS[section];
    const categorySegment = safeDecode(categoryParam);
    const subCategorySegment = safeDecode(subCategoryParam);
    const blogSegment = safeDecode(blogParam);

    let data: any = null;
    try {
      data = await config.fetchBlog(blogSegment);
    } catch {
      return { status: "unavailable", data: null, blog: null };
    }
    const blog: Entity | undefined = data?.data?.at(0);
    if (!blog) return { status: "not-found" };

    let categoryResult: any;
    try {
      categoryResult = await config.fetchCategory(categorySegment);
    } catch {
      return { status: "unavailable", data, blog };
    }
    const category: Entity | undefined = categoryResult?.data?.at(0);
    if (!category) return { status: "not-found" };

    const subCategory = ((category[config.subKey] || []) as Entity[]).find((sub) =>
      matches(sub, subCategorySegment)
    );
    if (!subCategory) return { status: "not-found" };

    const listed = ((subCategory[config.blogKey] || []) as Entity[]).some(
      (item) => item.documentId === blog.documentId
    );
    if (!listed) return { status: "not-found" };

    return {
      status: "ok",
      data,
      blog,
      category,
      subCategory,
      canonicalPath: config.path(category, subCategory, blog),
    };
  }
);

/** The requested path, decoded, for comparison with `canonicalPath`. */
export function requestedBlogPath(section: Section, categoryParam: string, subCategoryParam: string, blogParam: string) {
  return `/${section}/${safeDecode(categoryParam)}/${safeDecode(subCategoryParam)}/${safeDecode(blogParam)}`;
}

// ---------------------------------------------------------------------------
// SEO fields for article pages, built from the CMS entities (the URL slugs
// were showing up in titles, descriptions and breadcrumbs).

const STRAPI_URL = (process.env.NEXT_PUBLIC_STRAPI_URL || "https://dashboard.zoeholidays.com").replace(/\/+$/, "");

/** "egypt-travel-tips" -> "Egypt Travel Tips" (only when the CMS has no name). */
export function humanizeSlug(segment: string): string {
  return safeDecode(segment)
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Plain text of a markdown/HTML article body, for meta descriptions. */
export function plainExcerpt(body?: string | null): string {
  return (body || "")
    // Headings repeat the title / section names: start at the first paragraph.
    .replace(/<h[1-6][^>]*>[\s\S]*?<\/h[1-6]>/gi, " ")
    .replace(/^\s{0,3}#{1,6}\s.*$/gm, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ") // images
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1") // links -> text
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, "") // headings, quotes, list markers
    .replace(/[*_`~]+/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:!?])/g, "$1") // "Amphitheater , also" -> "Amphitheater, also"
    .trim();
}

/** Absolute URL of a Strapi media object (largest format first), or null. */
export function absoluteMediaUrl(media: any): string | null {
  const url =
    media?.formats?.large?.url ||
    media?.formats?.medium?.url ||
    media?.url ||
    (typeof media === "string" ? media : null);
  if (!url || typeof url !== "string") return null;
  return /^https?:\/\//i.test(url) ? url : `${STRAPI_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}

/** Display names of the three URL levels: CMS names, humanized slugs as fallback. */
export function blogRouteNames(
  route: BlogRoute,
  categoryParam: string,
  subCategoryParam: string,
  blogParam: string
): { category: string; subCategory: string; blog: string } {
  const ok = route.status === "ok";
  const blog = route.status === "not-found" ? null : route.blog;
  return {
    category: (ok && route.category.categoryName?.trim()) || humanizeSlug(categoryParam),
    subCategory: (ok && route.subCategory.categoryName?.trim()) || humanizeSlug(subCategoryParam),
    blog: blog?.title?.trim() || humanizeSlug(blogParam),
  };
}

// ---------------------------------------------------------------------------
// Category / subcategory pages (/inspiration/<cat>[/<sub>], /placesTogo/<cat>[/<sub>]).
// Without this check any segment rendered a 200, indexable page with a
// self-referencing canonical (/placesTogo/does-not-exist, /placesTogo/Giza).

export type CategoryRoute =
  /** Category (and subcategory) exist: canonicalise to `canonicalPath`. */
  | { status: "ok"; category: Entity; subCategory: Entity | null; canonicalPath: string; requestedPath: string }
  /** No such category, or the subcategory is not under it. */
  | { status: "not-found" }
  /** The CMS could not be reached: render as before, without validating. */
  | { status: "unavailable" };

/** Deduplicated per request (generateMetadata and the page share one lookup). */
export const resolveCategoryRoute = cache(
  async (section: Section, categoryParam: string, subCategoryParam?: string): Promise<CategoryRoute> => {
    const config = SECTIONS[section];
    const categorySegment = safeDecode(categoryParam).trim();
    let result: any;
    try {
      result = await config.fetchCategory(categorySegment);
    } catch {
      return { status: "unavailable" };
    }
    const category: Entity | undefined = result?.data?.at(0);
    if (!category) return { status: "not-found" };

    let subCategory: Entity | null = null;
    if (subCategoryParam !== undefined) {
      const subSegment = safeDecode(subCategoryParam).trim();
      subCategory =
        ((category[config.subKey] || []) as Entity[]).find((sub) => matches(sub, subSegment)) ?? null;
      if (!subCategory) return { status: "not-found" };
    }

    const canonicalPath = subCategory
      ? (section === "inspiration" ? inspireSubCategoryPath : placeSubCategoryPath)(category, subCategory)
      : (section === "inspiration" ? inspireCategoryPath : placeCategoryPath)(category);
    const requestedPath =
      `/${section}/${categorySegment}` + (subCategoryParam !== undefined ? `/${safeDecode(subCategoryParam).trim()}` : "");
    return { status: "ok", category, subCategory, canonicalPath, requestedPath };
  }
);
