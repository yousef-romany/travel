import { cache } from "react";
import { notFound } from "next/navigation";
import { type Cluster, GLOBAL_CLUSTER } from "./config";
import { findCluster } from "./clusters";
import { registerServerActiveCluster } from "./locale-state";
import { installStrapiLocaleAdapter } from "./strapi-adapter";

installStrapiLocaleAdapter();

/** One mutable store per server request (React cache scope). */
const getStore = cache((): { cluster: Cluster } => ({ cluster: GLOBAL_CLUSTER }));

registerServerActiveCluster(() => {
  const { cluster } = getStore();
  return { slug: cluster.slug, language: cluster.language, programIds: cluster.programIds };
});

/**
 * Call at the top of every page, layout and generateMetadata under [cluster]:
 * it resolves the cluster from the URL (404 for unknown ones) and makes the
 * Strapi fetches of this request use its language.
 */
export async function setPageCluster(
  params: Promise<object> | object | undefined
): Promise<Cluster> {
  const resolved = (await params) as { cluster?: string } | undefined;
  const cluster = await findCluster(resolved?.cluster);
  if (!cluster) notFound();
  getStore().cluster = cluster;
  return cluster;
}

/** The cluster set by setPageCluster for this request (global by default). */
export function getPageCluster(): Cluster {
  return getStore().cluster;
}

/** A bare path (/programs/x) in this request's cluster (/de/programs/x). For server redirects and raw <a>. */
export function localPath(path: string): string {
  const slug = getStore().cluster.slug;
  if (!path.startsWith("/") || slug === GLOBAL_CLUSTER.slug) return path;
  return path === "/" ? `/${slug}` : path.startsWith(`/${slug}/`) ? path : `/${slug}${path}`;
}
