import type { Metadata } from "next";
import { SITE_URL } from "@/lib/seo-config";
import { clusterPath, GLOBAL_CLUSTER, GLOBAL_SLUG, stripClusterPrefix, type Cluster } from "./config";
import { getClusters } from "./clusters";
import { getPageCluster } from "./request-store";
import { isLocalizedFor } from "./localized";

/** Absolute URL of a bare path (/programs/x) in a cluster. */
export function clusterUrl(slug: string, bare: string): string {
  const path = clusterPath(slug, bare);
  // Same form as the sitemap: the home page has no trailing slash.
  return path === "/" ? SITE_URL : `${SITE_URL}${path}`;
}

/** "/programs/x" from a canonical given as "/programs/x", an absolute URL, or a URL object. */
function toBarePath(value: unknown, slugs: string[]): string | null {
  if (!value) return null;
  const raw = value instanceof URL ? value.toString() : typeof value === "string" ? value : null;
  if (!raw) return null;
  let path = raw;
  if (/^https?:\/\//i.test(raw)) {
    try {
      const url = new URL(raw);
      if (url.origin !== new URL(SITE_URL).origin) return null;
      path = url.pathname + url.search;
    } catch {
      return null;
    }
  }
  if (!path.startsWith("/")) return null;
  return stripClusterPrefix(path, slugs);
}

const ogLocale = (hreflang: string) => {
  const [lang, region] = hreflang.split("-");
  return region ? `${lang.toLowerCase()}_${region.toUpperCase()}` : lang.toLowerCase();
};

/**
 * hreflang → URL for every active cluster that really has this page in its
 * language (see isLocalizedFor), plus "en" and x-default → the unprefixed URL.
 */
export async function clusterAlternates(bare: string): Promise<Record<string, string>> {
  const clusters = await getClusters();
  const localized = await Promise.all(clusters.map((c) => isLocalizedFor(c, bare)));
  const languages: Record<string, string> = { en: clusterUrl(GLOBAL_SLUG, bare) };
  clusters.forEach((c, i) => {
    if (localized[i] && !languages[c.hreflang]) languages[c.hreflang] = clusterUrl(c.slug, bare);
  });
  languages["x-default"] = clusterUrl(GLOBAL_SLUG, bare);
  return languages;
}

/**
 * Makes a page's metadata cluster-aware: canonical = this cluster's URL when
 * the page is really in the cluster's language, otherwise the global URL (an
 * English copy under /de must not compete with the English page);
 * alternates.languages = the hreflang of every cluster that has the page in
 * its language + x-default; og:url/locale follow the canonical. The home page uses the cluster's seoTitle/seoDescription.
 * `path` is the unprefixed path; without it the page's own canonical is used.
 * Call after setPageCluster().
 */
export async function clusterSeo(meta: Metadata, path?: string): Promise<Metadata> {
  const cluster: Cluster = getPageCluster() ?? GLOBAL_CLUSTER;
  const clusters = await getClusters();
  const slugs = clusters.map((c) => c.slug);
  const bare =
    (path ? stripClusterPrefix(path, slugs) : null) ??
    toBarePath(meta.alternates?.canonical, slugs) ??
    toBarePath(meta.openGraph?.url, slugs);
  if (!bare) return meta;

  const localized = await isLocalizedFor(cluster, bare);
  const canonicalCluster = localized ? cluster : GLOBAL_CLUSTER;
  const canonical = clusterUrl(canonicalCluster.slug, bare);
  const out: Metadata = {
    ...meta,
    alternates: {
      ...meta.alternates,
      canonical,
      languages: await clusterAlternates(bare),
    },
  };
  if (meta.openGraph) {
    out.openGraph = { ...meta.openGraph, url: canonical, locale: ogLocale(canonicalCluster.hreflang) };
  }
  if (bare === "/" && cluster.slug !== GLOBAL_SLUG) {
    if (cluster.seoTitle) {
      out.title = { absolute: cluster.seoTitle };
      if (out.openGraph) out.openGraph = { ...out.openGraph, title: cluster.seoTitle };
    }
    if (cluster.seoDescription) {
      out.description = cluster.seoDescription;
      if (out.openGraph) out.openGraph = { ...out.openGraph, description: cluster.seoDescription };
    }
  }
  return out;
}

/**
 * The canonical path of a bare path (/programs/x) for this request's cluster:
 * prefixed (/de/programs/x) when the page is really in the cluster's
 * language, otherwise the global path. Use it for URLs in structured data
 * (schema url/@id, breadcrumbs), so they match <link rel="canonical">.
 * Call after setPageCluster().
 */
export async function canonicalPathFor(bare: string): Promise<string> {
  const cluster: Cluster = getPageCluster() ?? GLOBAL_CLUSTER;
  const localized = await isLocalizedFor(cluster, bare);
  return clusterPath(localized ? cluster.slug : GLOBAL_SLUG, bare);
}
