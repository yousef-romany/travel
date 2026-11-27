/**
 * Shared helpers for rendering CMS article bodies (Strapi `details`) as MDX.
 * Used by the server renderer (blog pages) and the client renderer (card excerpts).
 */

/** Turn the loose HTML the CMS stores into markdown MDX can parse. */
export function cleanMdxSource(source: string): string {
  return (source || "")
    // Remove unclosed structural tags at end of lines
    .replace(/<(article|section|div|main|header|footer|aside|nav)\s*>\s*$/gm, "")
    .replace(/<\/(article|section|div|main|header|footer|aside|nav)\s*>\s*$/gm, "")
    // Remove all structural HTML tags entirely
    .replace(/<\/?(?:article|section|div|main|header|footer|aside|nav)[^>]*>/g, "\n")
    // Handle paragraph tags
    .replace(/<p>\s*$/gm, "")
    .replace(/<\/p>\s*$/gm, "")
    .replace(/<p>/g, "\n\n")
    .replace(/<\/p>/g, "\n\n")
    // Convert <h1-6> (with or without attributes) to markdown headings
    .replace(/<h([1-6])(?:\s[^>]*)?>/g, (_match, level) => "\n" + "#".repeat(parseInt(level, 10)) + " ")
    .replace(/<\/h[1-6]>/g, "\n\n")
    // Normalize whitespace
    .replace(/\n{3,}/g, "\n\n");
}

/** Strip every tag, for the plain-text fallback when MDX cannot parse. */
export function plainTextFromMdx(source: string): string {
  return (source || "").replace(/<[^>]*>/g, "").replace(/\n{3,}/g, "\n\n");
}

/**
 * Markdown for the fallback when the CMS HTML is not valid MDX: keeps the
 * structure (headings, paragraphs, list items, bold) and drops every other
 * tag, so a broken attribute no longer flattens the article into plain text.
 */
/** HTML <table> → GitHub-style Markdown table (first row is the header). */
function htmlTablesToMarkdown(source: string): string {
  return source.replace(/<table[\s\S]*?<\/table>/gi, (table) => {
    const rows = [...table.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map((row) =>
      [...row[1].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((cell) =>
        cell[1].replace(/<[^>]*>/g, "").replace(/\s+/g, " ").replace(/\|/g, "\\|").trim()
      )
    ).filter((cells) => cells.length);
    if (!rows.length) return "";
    const width = Math.max(...rows.map((r) => r.length));
    const line = (cells: string[]) => `| ${Array.from({ length: width }, (_, i) => cells[i] || "").join(" | ")} |`;
    return `\n\n${[line(rows[0]), line(Array(width).fill("---")), ...rows.slice(1).map(line)].join("\n")}\n\n`;
  });
}

export function markdownFromHtml(source: string): string {
  return plainTextFromMdx(
    cleanMdxSource(htmlTablesToMarkdown(source || ""))
      .replace(/<p(?:\s[^>]*)?>/g, "\n\n")
      .replace(/<br\s*\/?>/g, "\n")
      .replace(/<li(?:\s[^>]*)?>/g, "\n- ")
      .replace(/<\/(?:li|ul|ol)>/g, "\n")
      .replace(/<\/?(?:strong|b)(?:\s[^>]*)?>/g, "**")
      .replace(/<\/?(?:em|i)(?:\s[^>]*)?>/g, "*")
  )
    .replace(/[ \t]+\n/g, "\n")
    // HTML indentation would otherwise turn text into Markdown code blocks.
    .replace(/^[ \t]+/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

type MdxNode = {
  type: string;
  children?: MdxNode[];
  attributes?: Array<{ type: string; value?: unknown }>;
};

const JS_NODE_TYPES = new Set(["mdxjsEsm", "mdxFlowExpression", "mdxTextExpression"]);

/**
 * remark plugin: drop every piece of JavaScript from the MDX tree
 * (import/export, {expressions}, and expression-valued JSX attributes).
 * CMS content is compiled on the server, so it must never be able to run code there.
 */
export function remarkStripMdxJs() {
  const walk = (node: MdxNode) => {
    if (node.attributes) {
      node.attributes = node.attributes.filter(
        (attr) =>
          attr.type === "mdxJsxAttribute" &&
          (attr.value === null || attr.value === undefined || typeof attr.value === "string")
      );
    }
    if (node.children) {
      node.children = node.children.filter((child) => !JS_NODE_TYPES.has(child.type));
      node.children.forEach(walk);
    }
  };
  return (tree: MdxNode) => walk(tree);
}

/**
 * remark plugin: shift every heading one level down (# -> ##, max ######).
 * Article pages render their own <h1> (the title); CMS bodies usually start
 * with an <h1> too, which made two H1s per page.
 */
export function remarkDemoteHeadings() {
  const walk = (node: { type: string; depth?: number; children?: unknown[] }) => {
    if (node.type === "heading" && typeof node.depth === "number") node.depth = Math.min(6, node.depth + 1);
    (node.children as typeof node[] | undefined)?.forEach(walk);
  };
  return (tree: { type: string; children?: unknown[] }) => walk(tree);
}

/**
 * Many CMS articles write their sub-headings as plain one-line paragraphs
 * ("The Great Hypostyle Hall"), so they render as body text. This turns a
 * short, unpunctuated, single-line paragraph that is followed by more
 * content into an h2. Content in Strapi is not changed.
 */
export function remarkPromoteHeadingLines() {
  type MdNode = { type: string; value?: string; depth?: number; children?: MdNode[] };
  const textOf = (n: MdNode): string =>
    n.type === "text" ? n.value || "" : (n.children || []).map(textOf).join("");
  const inline = (n: MdNode) => n.type === "text" || n.type === "strong" || n.type === "emphasis";

  return (tree: MdNode) => {
    const kids = tree.children || [];
    kids.forEach((node, i) => {
      if (node.type !== "paragraph" || !node.children?.length || !node.children.every(inline)) return;
      const next = kids[i + 1];
      if (!next || !["paragraph", "list", "blockquote"].includes(next.type)) return;
      const text = textOf(node).trim();
      const words = text.split(/\s+/).length;
      if (text.length < 3 || text.length > 90 || words > 12) return;
      if (/[.!?,;:…)"'”]$/.test(text) || text.includes("\n")) return;
      if (/:\s*\S*\d/.test(text) || !/^[\p{Lu}\d"“]/u.test(text)) return; // "Hours: 6am", lower-case starts
      // Unwrap a single bold wrapper; headings are bold anyway.
      const children =
        node.children.length === 1 && node.children[0].type === "strong" ? node.children[0].children || [] : node.children;
      Object.assign(node, { type: "heading", depth: 2, children });
    });
  };
}
