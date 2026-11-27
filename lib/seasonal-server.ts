/**
 * Reads the seasonal themes from Strapi and returns the one active for this
 * cluster today (Cairo time). Uses fetch with a 5-minute revalidate, so a
 * season switched on/off in Strapi appears within minutes, with no deploy.
 * An older backend without these types simply means "no season".
 */
import { pickActiveSeason, toSeasonEntry, type ActiveSeason } from "@/lib/seasonal";

function strapiUrl(): string {
  return (process.env.STRAPI_HOST || process.env.NEXT_PUBLIC_STRAPI_URL || "https://dashboard.zoeholidays.com").replace(/\/$/, "");
}

async function getJson(path: string): Promise<any | null> {
  try {
    const res = await fetch(`${strapiUrl()}/api/${path}`, { next: { revalidate: 300 } } as RequestInit);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function getActiveSeason(clusterSlug: string, language = "en"): Promise<ActiveSeason | null> {
  const settings = await getJson("seasonal-setting");
  if (settings?.data && settings.data.enabled === false) return null;

  const list = "seasonal-themes?filters[enabled][$eq]=true&pagination[pageSize]=100";
  const [base, localized] = await Promise.all([
    getJson(list),
    language !== "en" ? getJson(`${list}&locale=${encodeURIComponent(language)}`) : Promise.resolve(null),
  ]);
  const rows: Record<string, unknown>[] = Array.isArray(base?.data) ? base.data : [];
  if (!rows.length) return null;

  // Greeting in the cluster's language when translated, else English.
  const byId = new Map<string, Record<string, unknown>>(
    (Array.isArray(localized?.data) ? localized.data : []).map((r: Record<string, unknown>) => [String(r.documentId), r])
  );
  const entries = rows.map((r) => {
    const t = byId.get(String(r.documentId));
    return toSeasonEntry(
      t
        ? { ...r, greeting: t.greeting || r.greeting, greetingLinkLabel: t.greetingLinkLabel || r.greetingLinkLabel }
        : r
    );
  });
  return pickActiveSeason(entries, { cluster: clusterSlug });
}
