"use client";

import { createContext, useContext, useMemo } from "react";
import { useRouter } from "next/navigation";
import { type Cluster, clusterPath, GLOBAL_CLUSTER, isNonPagePath } from "@/lib/i18n/config";
import { makeT, type Texts } from "@/lib/i18n/en";
import { setBrowserActiveCluster } from "@/lib/i18n/locale-state";
import { installStrapiLocaleAdapter } from "@/lib/i18n/strapi-adapter";

installStrapiLocaleAdapter();

export type ClusterOption = Pick<Cluster, "slug" | "name" | "language" | "hreflang">;

interface ClusterContextValue {
  cluster: Cluster;
  clusters: ClusterOption[];
  texts: Texts;
}

const ClusterContext = createContext<ClusterContextValue>({
  cluster: GLOBAL_CLUSTER,
  clusters: [],
  texts: {},
});

export function ClusterProvider({
  cluster,
  clusters,
  texts,
  children,
}: ClusterContextValue & { children: React.ReactNode }) {
  // Client-side Strapi requests (axios) use this cluster's language/picks.
  setBrowserActiveCluster({ slug: cluster.slug, language: cluster.language, programIds: cluster.programIds });
  const value = useMemo(() => ({ cluster, clusters, texts }), [cluster, clusters, texts]);
  return <ClusterContext.Provider value={value}>{children}</ClusterContext.Provider>;
}

export const useCluster = () => useContext(ClusterContext).cluster;
export const useClusterOptions = () => useContext(ClusterContext).clusters;
export const useClusterSlug = () => useContext(ClusterContext).cluster.slug;

/** `t("nav.programs")` in client components. */
export function useT() {
  const { texts } = useContext(ClusterContext);
  return useMemo(() => makeT(texts), [texts]);
}

/** Prefixes an internal path with the current cluster: `/programs` → `/de/programs`. */
export function useClusterPath() {
  const slug = useClusterSlug();
  return useMemo(
    () => (path: string) => (path.startsWith("/") && !isNonPagePath(path) ? clusterPath(slug, path) : path),
    [slug]
  );
}

/** useRouter() whose push/replace/prefetch keep the visitor in their cluster. */
export function useClusterRouter() {
  const router = useRouter();
  const localize = useClusterPath();
  return useMemo(
    () => ({
      ...router,
      push: (href: string, options?: Parameters<typeof router.push>[1]) => router.push(localize(href), options),
      replace: (href: string, options?: Parameters<typeof router.replace>[1]) => router.replace(localize(href), options),
      prefetch: (href: string, options?: Parameters<typeof router.prefetch>[1]) => router.prefetch(localize(href), options),
    }),
    [router, localize]
  );
}
