import { MetadataRoute } from "next";
import { getAllPages } from "@/lib/strapi-all-pages";
import { getClusters } from "@/lib/i18n/clusters";
import { clusterPath } from "@/lib/i18n/config";
import { isLocalizedFor } from "@/lib/i18n/localized";
import {
  encodePath,
  eventPath,
  inspireBlogPath,
  inspireCategoryPath,
  inspireSubCategoryPath,
  placeBlogPath,
  placeCategoryPath,
  placeSubCategoryPath,
  programPath,
} from "@/lib/links";

const API_URL =
  process.env.NEXT_PUBLIC_STRAPI_URL || "https://dashboard.zoeholidays.com";
const API_TOKEN = process.env.NEXT_PUBLIC_STRAPI_TOKEN || "";
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://zoeholidays.com";

interface Program {
  documentId: string;
  slug?: string;
  title: string;
  updatedAt?: string;
  Location?: string;
  images?: Array<{
    image?: string;
    url?: string;
    imageUrl?: string;
  }>;
}

interface Event {
  documentId: string;
  title: string;
  slug: string;
  updatedAt?: string;
  Location?: string;
}

interface Blog {
  documentId: string;
  slug?: string;
  title: string;
  updatedAt?: string;
}

interface Category {
  categoryName: string;
  slug?: string;
  updatedAt?: string;
  subcategories?: Array<{
    categoryName: string;
    slug?: string;
    updatedAt?: string;
    blogs?: Blog[];
  }>;
}

// Rebuild the sitemap hourly. Without this it is generated once at build time
// and keeps listing URLs whose CMS slug has since changed.
export const revalidate = 3600;

// Update only when shared page content, metadata, or internal linking changes.
const STATIC_PAGES_UPDATED = new Date("2026-10-07");
const SITE = SITE_URL;

async function getPrograms(): Promise<Program[]> {
  try {
    const response = await getAllPages(`${API_URL}/api/programs?populate=images`, {
      headers: { Authorization: `Bearer ${API_TOKEN}` },
    });
    return response.data.data || [];
  } catch (error) {
    return [];
  }
}

async function getEvents(): Promise<Event[]> {
  try {
    const response = await getAllPages(`${API_URL}/api/events?populate=*`, {
      headers: { Authorization: `Bearer ${API_TOKEN}` },
    });
    return response.data.data || [];
  } catch (error) {
    return [];
  }
}

async function getPlaceCategories(): Promise<Category[]> {
  try {
    const response = await getAllPages(
      `${API_URL}/api/place-to-go-categories?populate[place_to_go_subcategories][populate][place_to_go_blogs]=true`,
      {
        headers: { Authorization: `Bearer ${API_TOKEN}` },
      },
    );
    return (response.data.data || []).map((cat: any) => ({
      categoryName: cat.categoryName,
      slug: cat.slug,
      updatedAt: cat.updatedAt,
      subcategories: (cat.place_to_go_subcategories || []).map((sub: any) => ({
        categoryName: sub.categoryName,
        slug: sub.slug,
        updatedAt: sub.updatedAt,
        blogs: (sub.place_to_go_blogs || []).map((b: any) => ({
          title: b.title,
          slug: b.slug,
          documentId: b.documentId,
          updatedAt: b.updatedAt,
        })),
      })),
    }));
  } catch (error) {
    return [];
  }
}

async function getInspirationCategories(): Promise<Category[]> {
  try {
    const response = await getAllPages(
      `${API_URL}/api/inspire-categories?populate[inspire_subcategories][populate][inspire_blogs]=true`,
      {
        headers: { Authorization: `Bearer ${API_TOKEN}` },
      },
    );
    return (response.data.data || []).map((cat: any) => ({
      categoryName: cat.categoryName,
      slug: cat.slug,
      updatedAt: cat.updatedAt,
      subcategories: (cat.inspire_subcategories || []).map((sub: any) => ({
        categoryName: sub.categoryName,
        slug: sub.slug,
        updatedAt: sub.updatedAt,
        blogs: (sub.inspire_blogs || []).map((b: any) => ({
          title: b.title,
          slug: b.slug,
          documentId: b.documentId,
          updatedAt: b.updatedAt,
        })),
      })),
    }));
  } catch (error) {
    return [];
  }
}

async function globalSitemap(): Promise<MetadataRoute.Sitemap> {
  const [programs, events, placeCategories, inspirationCategories] =
    await Promise.all([
      getPrograms(),
      getEvents(),
      getPlaceCategories(),
      getInspirationCategories(),
    ]);

  // Static pages — only canonical, indexable pages (/terms redirects to /terms-and-conditions)
  const staticPages: MetadataRoute.Sitemap = [
    { url: SITE, lastModified: STATIC_PAGES_UPDATED, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE}/programs`, lastModified: STATIC_PAGES_UPDATED, changeFrequency: "weekly", priority: 0.9 },
    // /events is noindex while there are no active events (see events/page.tsx).
    ...(events.some((e) => (e as { isActive?: boolean }).isActive !== false)
      ? [{ url: `${SITE}/events`, lastModified: STATIC_PAGES_UPDATED, changeFrequency: "weekly" as const, priority: 0.9 }]
      : []),
    { url: `${SITE}/placesTogo`, lastModified: STATIC_PAGES_UPDATED, changeFrequency: "monthly", priority: 0.9 },
    { url: `${SITE}/inspiration`, lastModified: STATIC_PAGES_UPDATED, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE}/promo-codes`, lastModified: STATIC_PAGES_UPDATED, changeFrequency: "weekly", priority: 0.6 },
    { url: `${SITE}/about`, lastModified: STATIC_PAGES_UPDATED, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE}/contact`, lastModified: STATIC_PAGES_UPDATED, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE}/privacy-policy`, lastModified: STATIC_PAGES_UPDATED, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE}/terms-and-conditions`, lastModified: STATIC_PAGES_UPDATED, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE}/business-events`, lastModified: STATIC_PAGES_UPDATED, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE}/media-industry`, lastModified: STATIC_PAGES_UPDATED, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE}/tourism-investment`, lastModified: STATIC_PAGES_UPDATED, changeFrequency: "monthly", priority: 0.5 },
  ];

  const programPages: MetadataRoute.Sitemap = programs.map((program) => {
    const firstImage = program.images?.[0];
    const imageUrl = firstImage?.image || firstImage?.url || firstImage?.imageUrl;
    const fullImageUrl = imageUrl?.startsWith("http")
      ? imageUrl
      : imageUrl
        ? `${API_URL}${imageUrl}`
        : undefined;

    const lastModified = program.updatedAt ? new Date(program.updatedAt) : STATIC_PAGES_UPDATED;
    const daysSinceUpdate = Math.floor((Date.now() - lastModified.getTime()) / (1000 * 60 * 60 * 24));
    const changeFrequency: "weekly" | "monthly" = daysSinceUpdate > 90 ? "monthly" : "weekly";

    return {
      url: `${SITE}${encodePath(programPath(program))}`,
      lastModified,
      changeFrequency,
      images: fullImageUrl ? [fullImageUrl] : undefined,
    };
  });

  const eventPages: MetadataRoute.Sitemap = events.map((event) => {
    const lastModified = event.updatedAt ? new Date(event.updatedAt) : STATIC_PAGES_UPDATED;
    const daysSinceUpdate = Math.floor((Date.now() - lastModified.getTime()) / (1000 * 60 * 60 * 24));
    const changeFrequency: "weekly" | "monthly" = daysSinceUpdate > 30 ? "monthly" : "weekly";

    return {
      url: `${SITE}${encodePath(eventPath(event))}`,
      lastModified,
      changeFrequency,
    };
  });

  // Places to Go: categories, subcategories, blogs
  const placePages: MetadataRoute.Sitemap = [];
  placeCategories.forEach((cat) => {
    const catPath = placeCategoryPath(cat);
    if (catPath.endsWith("/")) return;
    const catLastMod = cat.updatedAt ? new Date(cat.updatedAt) : STATIC_PAGES_UPDATED;
    placePages.push({
      url: `${SITE}${encodePath(catPath)}`,
      lastModified: catLastMod,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    });
    (cat.subcategories || []).forEach((sub) => {
      const subPath = placeSubCategoryPath(cat, sub);
      if (subPath.endsWith("/")) return;
      const subLastMod = sub.updatedAt ? new Date(sub.updatedAt) : catLastMod;
      placePages.push({
        url: `${SITE}${encodePath(subPath)}`,
        lastModified: subLastMod,
        changeFrequency: "monthly" as const,
        priority: 0.6,
      });
      (sub.blogs || []).forEach((blog) => {
        const blogPath = placeBlogPath(cat, sub, blog);
        if (blogPath.endsWith("/")) return;
        placePages.push({
          url: `${SITE}${encodePath(blogPath)}`,
          lastModified: blog.updatedAt ? new Date(blog.updatedAt) : subLastMod,
          changeFrequency: "monthly" as const,
          priority: 0.5,
        });
      });
    });
  });

  // Inspiration: categories, subcategories, blogs
  const inspirationPages: MetadataRoute.Sitemap = [];
  inspirationCategories.forEach((cat) => {
    const catPath = inspireCategoryPath(cat);
    if (catPath.endsWith("/")) return;
    const catLastMod = cat.updatedAt ? new Date(cat.updatedAt) : STATIC_PAGES_UPDATED;
    inspirationPages.push({
      url: `${SITE}${encodePath(catPath)}`,
      lastModified: catLastMod,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    });
    (cat.subcategories || []).forEach((sub) => {
      const subPath = inspireSubCategoryPath(cat, sub);
      if (subPath.endsWith("/")) return;
      const subLastMod = sub.updatedAt ? new Date(sub.updatedAt) : catLastMod;
      inspirationPages.push({
        url: `${SITE}${encodePath(subPath)}`,
        lastModified: subLastMod,
        changeFrequency: "monthly" as const,
        priority: 0.6,
      });
      (sub.blogs || []).forEach((blog) => {
        const blogPath = inspireBlogPath(cat, sub, blog);
        if (blogPath.endsWith("/")) return;
        inspirationPages.push({
          url: `${SITE}${encodePath(blogPath)}`,
          lastModified: blog.updatedAt ? new Date(blog.updatedAt) : subLastMod,
          changeFrequency: "monthly" as const,
          priority: 0.5,
        });
      });
    });
  });

  return [
    ...staticPages,
    ...programPages,
    ...eventPages,
    ...placePages,
    ...inspirationPages,
  ];
}

/**
 * Every page in the global (unprefixed) cluster plus its copy in each active
 * country cluster (/us/..., /de/...) that really has the page in its language
 * (isLocalizedFor: an untranslated English copy under /de is left out, as it
 * canonicalises to the global URL), each entry carrying the hreflang
 * alternates (incl. x-default → unprefixed URL).
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [entries, clusters] = await Promise.all([globalSitemap(), getClusters()]);
  const site = SITE.replace(/\/+$/, "");
  const out: MetadataRoute.Sitemap = [];
  for (const entry of entries) {
    if (!entry.url.startsWith(site)) {
      out.push(entry);
      continue;
    }
    const bare = entry.url.slice(site.length) || "/";
    const urlFor = (slug: string) => {
      const path = clusterPath(slug, bare);
      return path === "/" ? site : `${site}${path}`;
    };
    const localized = (await Promise.all(clusters.map((c) => isLocalizedFor(c, bare)))).map(
      (ok, i) => (ok ? clusters[i] : null)
    ).filter((c): c is (typeof clusters)[number] => !!c);
    const languages: Record<string, string> = { en: urlFor("global") };
    for (const c of localized) if (!languages[c.hreflang]) languages[c.hreflang] = urlFor(c.slug);
    languages["x-default"] = urlFor("global");
    const alternates = localized.length ? { languages } : undefined;
    out.push({ ...entry, url: urlFor("global"), ...(alternates && { alternates }) });
    for (const c of localized) {
      out.push({ ...entry, url: urlFor(c.slug), priority: entry.priority ? Math.max(0.1, entry.priority - 0.1) : entry.priority, alternates });
    }
  }
  return out;
}

