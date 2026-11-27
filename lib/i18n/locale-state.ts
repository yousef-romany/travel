/**
 * Where the Strapi adapter reads the active cluster from.
 * - Server: a per-request React cache() store (request-store.ts registers the getter).
 * - Browser: a module variable set by <ClusterProvider>.
 * No server-only imports here: this file is bundled for both.
 */
export interface ActiveCluster {
  slug: string;
  language: string;
  programIds: string[];
}

const DEFAULT: ActiveCluster = { slug: "global", language: "en", programIds: [] };
let browserActive: ActiveCluster = DEFAULT;

type Getter = () => ActiveCluster | null;
const GETTER_KEY = "__zhActiveClusterGetter";

export function registerServerActiveCluster(getter: Getter) {
  (globalThis as any)[GETTER_KEY] = getter;
}

export function setBrowserActiveCluster(active: ActiveCluster) {
  if (typeof window !== "undefined") browserActive = active;
}

export function getActiveCluster(): ActiveCluster {
  if (typeof window !== "undefined") return browserActive;
  try {
    const getter = (globalThis as any)[GETTER_KEY] as Getter | undefined;
    return getter?.() ?? DEFAULT;
  } catch {
    return DEFAULT;
  }
}
