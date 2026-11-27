/**
 * Country sites ("clusters"): /us/... (English), /de/... (German), etc.
 * Unprefixed URLs are the built-in English "global" cluster. Clusters are
 * managed in Strapi (collection type "Cluster"). Shared by proxy, server and client.
 */
export interface Cluster {
  slug: string;
  name: string;
  /** Strapi i18n locale code used for content and UI text, e.g. "en", "de". */
  language: string;
  /** hreflang value, e.g. "en-US", "de-DE". */
  hreflang: string;
  /** ISO country codes that are sent to this cluster on the first visit. */
  countries: string[];
  /** documentIds of the programs this cluster shows in lists (empty = all). */
  programIds: string[];
  heroTitle?: string | null;
  heroSubtitle?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
}

export const GLOBAL_SLUG = "global";
export const DEFAULT_LANGUAGE = "en";
export const CLUSTER_COOKIE = "zh_cluster";
export const CLUSTER_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export const GLOBAL_CLUSTER: Cluster = {
  slug: GLOBAL_SLUG,
  name: "Global (English)",
  language: DEFAULT_LANGUAGE,
  hreflang: "en",
  countries: [],
  programIds: [],
};

const SLUG_RE = /^[a-z]{2,8}(-[a-z]{2,8})?$/;

/** Turns a raw Strapi cluster entry into a Cluster (null when unusable). */
export function toCluster(raw: any): Cluster | null {
  const slug = String(raw?.slug ?? "").trim().toLowerCase();
  if (!SLUG_RE.test(slug) || slug === GLOBAL_SLUG || raw?.isActive === false) return null;
  return {
    slug,
    name: String(raw?.name ?? slug),
    language: String(raw?.language ?? DEFAULT_LANGUAGE).trim() || DEFAULT_LANGUAGE,
    hreflang: String(raw?.hreflang ?? "").trim() || slug,
    countries: String(raw?.countries ?? "")
      .split(/[\s,;]+/)
      .map((c) => c.trim().toUpperCase())
      .filter((c) => /^[A-Z]{2}$/.test(c)),
    programIds: Array.isArray(raw?.programs)
      ? raw.programs.map((p: any) => p?.documentId).filter(Boolean)
      : [],
    heroTitle: raw?.heroTitle ?? null,
    heroSubtitle: raw?.heroSubtitle ?? null,
    seoTitle: raw?.seoTitle ?? null,
    seoDescription: raw?.seoDescription ?? null,
  };
}

/** `/programs/x` in cluster "de" → `/de/programs/x`; global keeps it unprefixed. */
export function clusterPath(slug: string | null | undefined, path: string): string {
  if (!path.startsWith("/") || path.startsWith("//")) return path;
  if (!slug || slug === GLOBAL_SLUG) return path;
  if (path === `/${slug}` || path.startsWith(`/${slug}/`) || path.startsWith(`/${slug}?`) || path.startsWith(`/${slug}#`)) {
    return path;
  }
  if (path === "/") return `/${slug}`;
  if (path.startsWith("/?") || path.startsWith("/#")) return `/${slug}${path.slice(1)}`;
  return `/${slug}${path}`;
}

/** Paths that are not pages and must never get a cluster prefix. */
export function isNonPagePath(path: string): boolean {
  return (
    path.startsWith("/api/") ||
    path.startsWith("/_next/") ||
    /^\/(sitemap|robots|manifest|image-sitemap|news-sitemap|video-sitemap|sitemap-index)\b/.test(path) ||
    /\.[a-z0-9]{2,5}$/i.test(path.split(/[?#]/)[0])
  );
}

/** Removes a known cluster prefix: `/de/programs` → `/programs`. */
export function stripClusterPrefix(path: string, slugs: string[]): string {
  const first = path.split("/")[1]?.split(/[?#]/)[0];
  if (first && (slugs.includes(first) || first === GLOBAL_SLUG)) {
    const rest = path.slice(first.length + 1);
    return rest && !rest.startsWith("?") && !rest.startsWith("#") ? rest : `/${rest}`;
  }
  return path;
}
