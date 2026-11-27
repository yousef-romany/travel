import { type Cluster, GLOBAL_CLUSTER, GLOBAL_SLUG, toCluster } from "./config";

/**
 * Active clusters from Strapi (`GET /api/clusters`), cached in memory for 5
 * minutes. If Strapi is down or has none, the site is just the global cluster.
 * Uses fetch (not axios), so the locale adapter never touches this request.
 */
const TTL_MS = 5 * 60 * 1000;
let cache: { at: number; clusters: Cluster[] } | null = null;
let inflight: Promise<Cluster[]> | null = null;

function strapiUrl(): string {
  return (process.env.STRAPI_HOST || process.env.NEXT_PUBLIC_STRAPI_URL || "https://dashboard.zoeholidays.com").replace(/\/$/, "");
}

async function load(): Promise<Cluster[]> {
  const token = process.env.STRAPI_TOKEN || process.env.NEXT_PUBLIC_STRAPI_TOKEN || "";
  const url =
    `${strapiUrl()}/api/clusters?filters[isActive][$eq]=true` +
    `&populate[programs][fields][0]=slug&pagination[pageSize]=100&sort=slug:asc`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const res = await fetch(url, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      signal: controller.signal,
      next: { revalidate: 300 },
    } as RequestInit);
    if (!res.ok) throw new Error(`clusters ${res.status}`);
    const json = await res.json();
    const list = (Array.isArray(json?.data) ? json.data : [])
      .map(toCluster)
      .filter((c: Cluster | null): c is Cluster => !!c);
    return list;
  } finally {
    clearTimeout(timer);
  }
}

/** Active clusters (without global). */
export async function getClusters(): Promise<Cluster[]> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.clusters;
  if (!inflight) {
    inflight = load()
      .then((clusters) => {
        cache = { at: Date.now(), clusters };
        return clusters;
      })
      .catch(() => {
        // Keep serving the last good list; otherwise everything is global.
        const clusters = cache?.clusters ?? [];
        cache = { at: Date.now() - TTL_MS + 30_000, clusters }; // retry in 30s
        return clusters;
      })
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

/** The cluster for a URL segment; global for "global"; null when unknown. */
export async function findCluster(slug: string | null | undefined): Promise<Cluster | null> {
  if (!slug || slug === GLOBAL_SLUG) return GLOBAL_CLUSTER;
  const clusters = await getClusters();
  return clusters.find((c) => c.slug === slug) ?? null;
}
