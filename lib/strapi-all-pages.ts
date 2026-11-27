import axios, { type AxiosRequestConfig } from "axios";

const PAGE_SIZE = 100;
const MAX_PAGES = 50;

/**
 * Drop-in for `axios.get(url, config)` on a Strapi collection that follows
 * pagination, so lists are not cut at Strapi's default page size (25). Used by
 * the sitemaps, which must list every document. Resolves to the same shape as
 * axios (`{ data: { data: [...] } }`) so call sites stay unchanged.
 */
export async function getAllPages(url: string, config?: AxiosRequestConfig): Promise<{ data: { data: any[] } }> {
  // Any page size / limit already in the URL is replaced by ours.
  const base = url.replace(/[?&]pagination\[(?:limit|pageSize|page|start)\]=\d+/g, "").replace(/\?&/, "?");
  const sep = base.includes("?") ? "&" : "?";
  const all: any[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const response = await axios.get(
      `${base}${sep}pagination[page]=${page}&pagination[pageSize]=${PAGE_SIZE}`,
      config
    );
    const data = response.data?.data;
    if (Array.isArray(data)) all.push(...data);
    const pageCount = response.data?.meta?.pagination?.pageCount ?? 1;
    if (page >= pageCount) break;
  }
  return { data: { data: all } };
}
