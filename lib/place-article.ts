import type { MDXRemoteSerializeResult } from "next-mdx-remote";
import { serialize } from "next-mdx-remote/serialize";
import remarkGfm from "remark-gfm";
import {
  cleanMdxSource,
  markdownFromHtml,
  plainTextFromMdx,
  remarkPromoteHeadingLines,
  remarkStripMdxJs,
} from "@/lib/mdx-content";

/**
 * Compiles a Places to Go article (CMS HTML / Markdown / MDX) for an SEO- and
 * AI-friendly page:
 * - the article's own title line becomes the page subtitle (the page already
 *   has the place name as its only h1), so it is not repeated as a heading;
 * - headings are normalised so the top level is h2 (h2 → h3 → …, no skipped
 *   levels), and get stable ids for a table of contents / jump links;
 * - CMS HTML that is not valid MDX falls back to Markdown that keeps the
 *   headings, paragraphs and lists instead of flattening to plain text.
 */

export interface ArticleHeading {
  id: string;
  text: string;
  depth: number;
}

export interface CompiledArticle {
  source: MDXRemoteSerializeResult | null;
  /** Used only if both compilations fail. */
  paragraphs: string[];
  headings: ArticleHeading[];
  /** The article's leading title line ("Karnak Temple: Where Ancient Egypt Still Speaks"). */
  lead: string | null;
  wordCount: number;
}

type MdNode = { type: string; value?: string; depth?: number; children?: MdNode[]; data?: Record<string, unknown> };

const textOf = (n: MdNode): string => (n.type === "text" || n.type === "inlineCode" ? n.value || "" : (n.children || []).map(textOf).join(""));

export function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "section"
  );
}

/** Top-level headings start at h2; each heading gets a unique id and is collected. */
function remarkNormalizeHeadings(collector: ArticleHeading[]) {
  return () => (tree: MdNode) => {
    const headings = (tree.children || []).filter((n) => n.type === "heading");
    if (!headings.length) return;
    const minDepth = Math.min(...headings.map((h) => h.depth || 2));
    const used = new Set<string>();
    for (const h of headings) {
      h.depth = Math.min(6, Math.max(2, (h.depth || 2) + (2 - minDepth)));
      const text = textOf(h).trim();
      let id = slugify(text);
      for (let i = 2; used.has(id); i++) id = `${slugify(text)}-${i}`;
      used.add(id);
      h.data = { ...(h.data || {}), hProperties: { id } };
      collector.push({ id, text, depth: h.depth });
    }
  };
}

const decode = (s: string) =>
  s.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"');

/** Pulls a leading <h1>/# title off the body. */
export function splitLeadingTitle(source: string): { lead: string | null; body: string } {
  const src = source || "";
  const html = src.match(/^\s*(?:<(?:div|section|article)[^>]*>\s*)*<h1[^>]*>([\s\S]*?)<\/h1>/i);
  if (html) {
    const lead = decode(html[1].replace(/<[^>]*>/g, "")).trim();
    return { lead: lead || null, body: src.replace(html[0], (m) => m.replace(/<h1[^>]*>[\s\S]*?<\/h1>/i, "")) };
  }
  const md = src.match(/^\s*#\s+(.+)\n/);
  if (md) return { lead: md[1].replace(/[*_`]/g, "").trim() || null, body: src.slice(md[0].length) };
  return { lead: null, body: src };
}

export async function compileArticle(mdx?: string | null): Promise<CompiledArticle> {
  const { lead, body } = splitLeadingTitle(mdx || "");
  const plain = plainTextFromMdx(body);
  const wordCount = plain.split(/\s+/).filter(Boolean).length;
  let headings: ArticleHeading[] = [];

  try {
    const source = await serialize(cleanMdxSource(body), {
      mdxOptions: {
        remarkPlugins: [remarkStripMdxJs, remarkPromoteHeadingLines, remarkNormalizeHeadings(headings), remarkGfm],
      },
    });
    return { source, paragraphs: [], headings, lead, wordCount };
  } catch {
    headings = [];
  }

  try {
    // Plain Markdown (not MDX): stray { or < can no longer break compilation.
    const source = await serialize(markdownFromHtml(body), {
      mdxOptions: {
        format: "md",
        remarkPlugins: [remarkPromoteHeadingLines, remarkNormalizeHeadings(headings), remarkGfm],
      },
    });
    return { source, paragraphs: [], headings, lead, wordCount };
  } catch (error) {
    console.error("Place article could not be compiled; showing paragraphs:", error);
  }

  return {
    source: null,
    paragraphs: plain.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean),
    headings: [],
    lead,
    wordCount,
  };
}
