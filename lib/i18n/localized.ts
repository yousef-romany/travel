import { type Cluster, DEFAULT_LANGUAGE } from "./config";

/**
 * Is a page really available in a cluster's language?
 *
 * A non-English cluster (/de) shows English text wherever Strapi has no
 * translation. Marking those pages hreflang="de-DE" with their own canonical
 * tells search engines they are German pages when they are English duplicates.
 * So a page only counts as localized for a cluster when:
 *   - the cluster's language is English (/us is a regional variant), or
 *   - it is a CMS document (program, event, article, category, subcategory)
 *     that has a translation in that language.
 * Static and list pages (home, about, /programs, ...) are mostly hard-coded
 * English, so they do not count until that changes (see LOCALIZED_STATIC_PATHS).
 *
 * Uses fetch (not axios), so the Strapi locale adapter never touches these requests.
 */

/** Static/list paths whose content is translated for every non-English cluster. Empty today. */
const LOCALIZED_STATIC_PATHS = new Set<string>([]);

type Route = { re: RegExp; collection: string };

// Most specific first.
const ROUTES: Route[] = [
  { re: /^\/programs\/([^/]+)$/, collection: "programs" },
  { re: /^\/events\/([^/]+)$/, collection: "events" },
  { re: /^\/inspiration\/[^/]+\/[^/]+\/([^/]+)$/, collection: "inspire-blogs" },
  { re: /^\/inspiration\/[^/]+\/([^/]+)$/, collection: "inspire-subcategories" },
  { re: /^\/inspiration\/([^/]+)$/, collection: "inspire-categories" },
  { re: /^\/placesTogo\/[^/]+\/[^/]+\/([^/]+)$/, collection: "place-to-go-blogs" },
  { re: /^\/placesTogo\/[^/]+\/([^/]+)$/, collection: "place-to-go-subcategories" },
  { re: /^\/placesTogo\/([^/]+)$/, collection: "place-to-go-categories" },
];

// Fields tried in order to map a URL segment to a documentId (older backends
// answer 400 for an unknown `slug` key).
const KEY_FIELDS: Record<string, string[][]> = {
  programs: [["slug", "title"], ["title"]],
  events: [["slug", "title"], ["title"]],
  "inspire-blogs": [["slug", "title"], ["title"]],
  "place-to-go-blogs": [["slug", "title"], ["title"]],
  "inspire-categories": [["slug", "categoryName"], ["categoryName"]],
  "inspire-subcategories": [["slug", "categoryName"], ["categoryName"]],
  "place-to-go-categories": [["slug", "categoryName"], ["categoryName"]],
  "place-to-go-subcategories": [["slug", "categoryName"], ["categoryName"]],
};

const TTL_MS = 5 * 60 * 1000;
const PAGE_SIZE = 100;
const MAX_PAGES = 50;

function strapiUrl(): string {
  return (process.env.STRAPI_HOST || process.env.NEXT_PUBLIC_STRAPI_URL || "https://dashboard.zoeholidays.com").replace(/\/$/, "");
}

async function fetchAll(collection: string, fields: string[], locale?: string): Promise<any[]> {
  const token = process.env.STRAPI_TOKEN || process.env.NEXT_PUBLIC_STRAPI_TOKEN || "";
  const fieldParams = ["documentId", ...fields].map((f, i) => `fields[${i}]=${encodeURIComponent(f)}`).join("&");
  const out: any[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const url =
      `${strapiUrl()}/api/${collection}?${fieldParams}` +
      `&pagination[page]=${page}&pagination[pageSize]=${PAGE_SIZE}` +
      (locale ? `&locale=${encodeURIComponent(locale)}` : "");
    const res = await fetch(url, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      next: { revalidate: 300 },
    } as RequestInit);
    if (!res.ok) throw new Error(`${collection} ${res.status}`);
    const json = await res.json();
    out.push(...(Array.isArray(json?.data) ? json.data : []));
    if (page >= (json?.meta?.pagination?.pageCount ?? 1)) break;
  }
  return out;
}

/** URL segment (slug, legacy title/name) -> documentId, from the English documents. */
async function loadKeys(collection: string): Promise<Map<string, string>> {
  let lastError: unknown;
  for (const fields of KEY_FIELDS[collection] ?? [["slug"]]) {
    try {
      const docs = await fetchAll(collection, fields);
      const map = new Map<string, string>();
      for (const doc of docs) {
        if (!doc?.documentId) continue;
        for (const f of fields) {
          const value = typeof doc[f] === "string" ? doc[f].trim() : "";
          if (value && !map.has(value)) map.set(value, doc.documentId);
        }
      }
      return map;
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError;
}

/** documentIds that have a translation in `language`. */
async function loadTranslated(collection: string, language: string): Promise<Set<string>> {
  const docs = await fetchAll(collection, [], language);
  return new Set(docs.map((d) => d?.documentId).filter(Boolean));
}

// In-memory caches that keep the last good value when Strapi is unreachable,
// so canonicals do not flip back and forth.
type Entry<T> = { at: number; value?: T; inflight?: Promise<T | undefined> };
const caches = new Map<string, Entry<unknown>>();

function cached<T>(key: string, load: () => Promise<T>): Promise<T | undefined> {
  const entry = (caches.get(key) as Entry<T> | undefined) ?? { at: 0 };
  caches.set(key, entry);
  if (entry.value !== undefined && Date.now() - entry.at < TTL_MS) return Promise.resolve(entry.value);
  if (!entry.inflight) {
    entry.inflight = load()
      .then((value) => {
        entry.value = value;
        entry.at = Date.now();
        return value;
      })
      .catch(() => {
        entry.at = Date.now() - TTL_MS + 30_000; // retry in 30s
        return entry.value;
      })
      .finally(() => {
        entry.inflight = undefined;
      });
  }
  return entry.inflight;
}

function decode(segment: string): string {
  try {
    return decodeURIComponent(segment).trim();
  } catch {
    return segment.trim();
  }
}

/** Whether `bare` (an unprefixed path like /programs/x) is really available in `cluster`'s language. */
export async function isLocalizedFor(cluster: Pick<Cluster, "language">, bare: string): Promise<boolean> {
  const language = (cluster.language || DEFAULT_LANGUAGE).toLowerCase();
  if (language === DEFAULT_LANGUAGE || language.startsWith(`${DEFAULT_LANGUAGE}-`)) return true;

  const path = (bare.split(/[?#]/)[0] || "/").replace(/\/+$/, "") || "/";
  if (LOCALIZED_STATIC_PATHS.has(path)) return true;

  for (const route of ROUTES) {
    const match = path.match(route.re);
    if (!match) continue;
    const [keys, translated] = await Promise.all([
      cached(`keys:${route.collection}`, () => loadKeys(route.collection)),
      cached(`loc:${route.collection}:${language}`, () => loadTranslated(route.collection, language)),
    ]);
    const documentId = keys?.get(decode(match[1]));
    // Unknown (or Strapi unreachable with nothing cached): not claimed as translated.
    return !!documentId && !!translated?.has(documentId);
  }
  return false;
}
