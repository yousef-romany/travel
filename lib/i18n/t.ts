import { makeT, type Texts, type TFunction } from "./en";
import { getPageCluster } from "./request-store";

function strapiUrl(): string {
  return (process.env.STRAPI_HOST || process.env.NEXT_PUBLIC_STRAPI_URL || "https://dashboard.zoeholidays.com").replace(/\/$/, "");
}

/** UI texts for a language from Strapi `site-text` (cached 5 minutes). */
export async function getSiteTexts(language: string): Promise<Texts> {
  try {
    const token = process.env.STRAPI_TOKEN || process.env.NEXT_PUBLIC_STRAPI_TOKEN || "";
    const res = await fetch(`${strapiUrl()}/api/site-text?locale=${encodeURIComponent(language)}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      next: { revalidate: 300 },
    } as RequestInit);
    if (!res.ok) return {};
    const json = await res.json();
    const texts = json?.data?.texts;
    return texts && typeof texts === "object" && !Array.isArray(texts) ? (texts as Texts) : {};
  } catch {
    return {};
  }
}

/** Server components: `const t = await getT();` (after setPageCluster). */
export async function getT(): Promise<TFunction> {
  return makeT(await getSiteTexts(getPageCluster().language));
}
