import axios, { type AxiosAdapter, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";
import { getActiveCluster } from "./locale-state";

/**
 * Makes every existing `axios.get(<Strapi>/api/...)` call cluster-aware without
 * editing the fetchers in fetch/*.ts:
 *
 * - Non-English cluster: requests the English list/entry as before AND the same
 *   query with `locale=<language>`, then merges per field by documentId. A
 *   translated field wins; an empty one falls back to English. Lists keep the
 *   English order and documents without a translation stay English.
 * - Cluster with program picks: program lists get `filters[documentId][$in]`
 *   (lookups by slug/documentId/title are left alone, so detail pages work).
 *
 * Prices, slugs, images and other shared fields always come from English, so
 * every cluster shows the same USD prices.
 */

const LOCALIZED_PATH =
  /^\/api\/(programs|place-to-go-blogs|place-to-go-categories|place-to-go-subcategories|inspire-blogs|inspire-categories|inspire-subcategories|events|include-excludes|services)(\/[^/?#]+)?\/?$/;

const SHARED_KEYS = new Set([
  "id", "documentId", "slug", "price", "rating", "duration", "tripType", "startTime", "endTime",
  "program_status", "group_tiers", "package_rates", "seasonal_prices", "accommodations",
  "images", "image", "featuredImage", "gallery", "lat", "lng", "startDate", "endDate",
  "capacity", "attendees", "isActive", "isFeatured", "eventType", "type",
  "createdAt", "updatedAt", "publishedAt",
]);

function strapiOrigins(): string[] {
  const urls = [
    process.env.NEXT_PUBLIC_STRAPI_URL,
    process.env.STRAPI_HOST,
    "https://dashboard.zoeholidays.com",
  ];
  const out: string[] = [];
  for (const u of urls) {
    try {
      if (u) out.push(new URL(u).origin);
    } catch {
      /* ignore */
    }
  }
  return out;
}

const isEmpty = (v: unknown) =>
  v == null || v === "" || (Array.isArray(v) && v.length === 0);

const isMedia = (v: any): boolean =>
  Array.isArray(v)
    ? v.length > 0 && isMedia(v[0])
    : !!v && typeof v === "object" && ("mime" in v || "formats" in v);

const isDoc = (v: any) => !!v && typeof v === "object" && !Array.isArray(v) && "documentId" in v;

export function mergeDoc(en: any, loc: any): any {
  if (!isDoc(en) || !isDoc(loc) || en.documentId !== loc.documentId) return en;
  const out: Record<string, unknown> = { ...en };
  for (const key of Object.keys(loc)) {
    const ev = en[key];
    const lv = loc[key];
    if (!(key in en)) {
      out[key] = lv;
      continue;
    }
    if (SHARED_KEYS.has(key) || isEmpty(lv) || isMedia(ev)) continue;
    if (Array.isArray(lv) && lv.every(isDoc)) {
      // A translator linked relations: use theirs, each filled from English.
      const enById = new Map((Array.isArray(ev) ? ev : []).filter(isDoc).map((d: any) => [d.documentId, d]));
      out[key] = lv.map((d: any) => (enById.has(d.documentId) ? mergeDoc(enById.get(d.documentId), d) : d));
      continue;
    }
    if (isDoc(lv)) {
      out[key] = isDoc(ev) && ev.documentId === lv.documentId ? mergeDoc(ev, lv) : lv;
      continue;
    }
    out[key] = lv;
  }
  return out;
}

function mergeBodies(en: any, loc: any): any {
  if (!en || typeof en !== "object" || !loc || typeof loc !== "object") return en;
  if (Array.isArray(en.data)) {
    const byId = new Map<string, any>((Array.isArray(loc.data) ? loc.data : []).filter(isDoc).map((d: any) => [d.documentId, d]));
    return { ...en, data: en.data.map((d: any) => (isDoc(d) && byId.has(d.documentId) ? mergeDoc(d, byId.get(d.documentId)) : d)) };
  }
  if (isDoc(en.data) && isDoc(loc.data)) return { ...en, data: mergeDoc(en.data, loc.data) };
  return en;
}

const parse = (data: unknown): any => {
  if (typeof data !== "string") return data;
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
};

const withQuery = (url: string, extra: string) => (extra ? `${url}${url.includes("?") ? "&" : "?"}${extra}` : url);

const ids = (list: string[], key = "filters[documentId][$in]") =>
  list.map((id, i) => `${key}[${i}]=${encodeURIComponent(id)}`).join("&");

/** Keeps only populate/fields params of a query string (for refetching by id). */
function shapeParams(search: string): string {
  return search
    .replace(/^\?/, "")
    .split("&")
    .filter((p) => /^(populate|fields)(\[|%5B|=)/i.test(p))
    .join("&");
}

/** True for program lookups by slug/documentId/title (detail pages): no picks filter. */
function isLookup(search: string): boolean {
  const s = decodeURIComponent(search);
  return /filters\[(slug|title)\]/.test(s) || /filters\[documentId\]\[\$eq\]/.test(s) || /filters\[\$or\]/.test(s);
}

let installed = false;

export function installStrapiLocaleAdapter() {
  if (installed) return;
  installed = true;
  const base = axios.getAdapter(axios.defaults.adapter) as AxiosAdapter;
  const origins = strapiOrigins();

  const wrapped: AxiosAdapter = async (config: InternalAxiosRequestConfig) => {
    const method = (config.method || "get").toLowerCase();
    const active = getActiveCluster();
    const translate = active.language && active.language !== "en";
    const picks = active.programIds.length > 0;
    if (method !== "get" || (!translate && !picks)) return base(config);

    let url: URL;
    try {
      url = new URL(axios.getUri(config));
    } catch {
      return base(config);
    }
    const match = url.pathname.match(LOCALIZED_PATH);
    if (!origins.includes(url.origin) || !match || /[?&]locale=/.test(url.search)) return base(config);

    const raw = axios.getUri(config);
    const isCollection = !match[2];
    let enUrl = raw;
    if (picks && match[1] === "programs" && isCollection && !isLookup(url.search)) {
      enUrl = withQuery(raw, ids(active.programIds));
    }
    const plain = (u: string): InternalAxiosRequestConfig => ({ ...config, url: u, baseURL: undefined, params: undefined });

    if (!translate) return base(plain(enUrl));

    const locUrl = withQuery(enUrl, `locale=${encodeURIComponent(active.language)}`);
    const [enRes, locRes] = await Promise.allSettled([base(plain(enUrl)), base(plain(locUrl))]);
    if (enRes.status === "rejected") throw enRes.reason;
    if (locRes.status === "rejected") return enRes.value;

    const en = parse(enRes.value.data);
    let loc = parse(locRes.value.data);
    if (!en || !loc) return enRes.value;

    // Documents the locale query missed (e.g. a filter on an untranslated
    // relation): fetch their translations by documentId.
    if (isCollection && Array.isArray(en.data) && Array.isArray(loc.data)) {
      const have = new Set(loc.data.map((d: any) => d?.documentId));
      const missing = en.data.map((d: any) => d?.documentId).filter((id: string) => id && !have.has(id));
      if (missing.length) {
        const byIdUrl = withQuery(
          `${url.origin}${url.pathname}?locale=${encodeURIComponent(active.language)}`,
          [shapeParams(url.search), ids(missing), `pagination[pageSize]=${missing.length}`].filter(Boolean).join("&")
        );
        try {
          const extra = parse((await base(plain(byIdUrl))).data);
          if (Array.isArray(extra?.data)) loc = { ...loc, data: [...loc.data, ...extra.data] };
        } catch {
          /* keep English for those */
        }
      }
    }

    const merged = mergeBodies(en, loc);
    return {
      ...(enRes.value as AxiosResponse),
      data: typeof enRes.value.data === "string" ? JSON.stringify(merged) : merged,
    };
  };

  axios.defaults.adapter = wrapped;
}
