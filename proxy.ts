import { NextResponse, type NextRequest } from "next/server";
import { CLUSTER_COOKIE, CLUSTER_COOKIE_MAX_AGE, GLOBAL_SLUG } from "@/lib/i18n/config";
import { getClusters } from "@/lib/i18n/clusters";

/**
 * Country sites ("clusters"), e.g. /us/... and /de/...:
 *
 * 1. /<active cluster>/... → served as is; the cookie remembers it (an explicit URL wins).
 * 2. Unprefixed, no cookie → country from cf-ipcountry / x-vercel-ip-country;
 *    a matching cluster gets a 307 to /<slug>/..., otherwise "global" is remembered.
 * 3. Unprefixed, cookie = a cluster → 307 to /<slug>/... (old links, Google results).
 * Unprefixed pages are the English "global" cluster: they are rewritten to
 * /global/... internally, so the visible URL never changes, and a direct
 * /global/... request gets a 308 to the unprefixed URL. Bots are never redirected.
 */

const BOT_UA =
  /bot\b|bot\/|crawl|spider|slurp|mediapartners|adsbot|google-inspectiontool|googleother|storebot|feedfetcher|bingpreview|facebookexternalhit|facebookcatalog|meta-externalagent|embedly|quora link preview|whatsapp|telegram|discord|linkedin|twitter|pinterest|slack|skype|vkshare|lighthouse|pagespeed|headless|petal|yandex|baidu|duckduck|applebot|sogou|exabot|semrush|ahrefs|mj12|dotbot|rogerbot|screaming frog|gptbot|chatgpt|oai-searchbot|claude|anthropic|perplexity|ccbot|bytespider|amazonbot|cohere|ia_archiver|archive\.org/i;

const setClusterCookie = (res: NextResponse, slug: string, secure: boolean) =>
  res.cookies.set(CLUSTER_COOKIE, slug, {
    path: "/",
    maxAge: CLUSTER_COOKIE_MAX_AGE,
    sameSite: "lax",
    secure,
  });

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const first = pathname.split("/")[1] ?? "";

  // /global/x → /x (the global cluster has no prefix).
  if (first === GLOBAL_SLUG) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(GLOBAL_SLUG.length + 1) || "/";
    return NextResponse.redirect(url, 308);
  }

  const clusters = await getClusters();
  const slugs = clusters.map((c) => c.slug);
  const isBot = BOT_UA.test(request.headers.get("user-agent") || "");
  const secure = request.nextUrl.protocol === "https:";
  const cookie = request.cookies.get(CLUSTER_COOKIE)?.value;

  // 1. Explicit cluster prefix.
  if (slugs.includes(first)) {
    const res = NextResponse.next();
    if (!isBot && cookie !== first) setClusterCookie(res, first, secure);
    return res;
  }

  // 2 + 3. Unprefixed: maybe send a human to their cluster.
  let rememberGlobal = false;
  const method = request.method.toUpperCase();
  if (!isBot && (method === "GET" || method === "HEAD") && slugs.length > 0) {
    let target: string | null = null;
    if (cookie && (cookie === GLOBAL_SLUG || slugs.includes(cookie))) {
      target = cookie === GLOBAL_SLUG ? null : cookie;
    } else {
      const country = (
        request.headers.get("cf-ipcountry") ||
        request.headers.get("x-vercel-ip-country") ||
        ""
      ).toUpperCase();
      target = clusters.find((c) => country && c.countries.includes(country))?.slug ?? null;
      rememberGlobal = !target;
    }
    if (target) {
      const url = request.nextUrl.clone();
      url.pathname = pathname === "/" ? `/${target}` : `/${target}${pathname}`;
      url.search = search;
      const res = NextResponse.redirect(url, 307);
      res.headers.set("Cache-Control", "private, no-store");
      res.headers.set("Vary", "Cookie");
      if (cookie !== target) setClusterCookie(res, target, secure);
      return res;
    }
  }

  // Serve the global cluster under the same visible URL.
  const url = request.nextUrl.clone();
  url.pathname = pathname === "/" ? `/${GLOBAL_SLUG}` : `/${GLOBAL_SLUG}${pathname}`;
  const res = NextResponse.rewrite(url);
  if (rememberGlobal) setClusterCookie(res, GLOBAL_SLUG, secure);
  return res;
}

export const config = {
  // Pages only: no API routes, Next internals or files (sitemaps, robots, images...).
  matcher: ["/((?!api/|_next/|.*\\.[a-zA-Z0-9]+$).*)"],
};
