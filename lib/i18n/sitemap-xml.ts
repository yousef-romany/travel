import { getClusters } from "./clusters";
import { clusterPath } from "./config";
import { isLocalizedFor } from "./localized";

/**
 * Repeats every <url> block of a sitemap XML for each active country cluster
 * (/us/..., /de/...) that really has the page in its language, so the
 * image/video sitemaps cover the same pages as sitemap.xml. Blocks whose <loc>
 * is not on `siteUrl` are left alone.
 */
export async function withClusterUrls(xml: string, siteUrl: string): Promise<string> {
  const clusters = await getClusters();
  if (clusters.length === 0) return xml;
  const site = siteUrl.replace(/\/+$/, "");
  const blocks = xml.match(/([ \t]*)<url>[\s\S]*?<\/url>\n?/g) ?? [];
  const copiesFor = new Map<string, string>();
  for (const block of blocks) {
    const loc = block.match(/<loc>([^<]+)<\/loc>/)?.[1]?.trim();
    if (!loc || !loc.startsWith(site)) continue;
    const bare = loc.slice(site.length) || "/";
    const localized = await Promise.all(clusters.map((c) => isLocalizedFor(c, bare)));
    const copies = clusters
      .filter((_, i) => localized[i])
      .map((c) => block.replace(/<loc>[^<]+<\/loc>/, `<loc>${site}${clusterPath(c.slug, bare)}</loc>`));
    copiesFor.set(block, [block, ...copies].join(block.endsWith("\n") ? "" : "\n"));
  }
  return xml.replace(/([ \t]*)<url>[\s\S]*?<\/url>\n?/g, (block) => copiesFor.get(block) ?? block);
}
