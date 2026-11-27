import type { MDXRemoteSerializeResult } from "next-mdx-remote";
import { serialize } from "next-mdx-remote/serialize";
import remarkGfm from "remark-gfm";
import remarkToc from "remark-toc";
import rehypeHighlight from "rehype-highlight";
import { cleanMdxSource, markdownFromHtml, plainTextFromMdx, remarkDemoteHeadings, remarkPromoteHeadingLines, remarkStripMdxJs } from "@/lib/mdx-content";
import MDXContent from "./MDXContent";

/**
 * Server-compiled MDX for CMS article bodies, so the full text is in the
 * initial HTML that search engines receive (the client MDXRenderer only
 * showed a spinner until JavaScript ran). Compilation happens here on the
 * server; MDXContent then renders the result during SSR.
 */
export default async function MDXServerRenderer({
  mdxString,
  promoteHeadings = false,
}: {
  mdxString?: string | null;
  /** Turn one-line "title" paragraphs into h2 (see remarkPromoteHeadingLines). */
  promoteHeadings?: boolean;
}) {
  if (!mdxString) return null;

  let source: MDXRemoteSerializeResult | null = null;
  try {
    source = await serialize(cleanMdxSource(mdxString), {
      mdxOptions: {
        remarkPlugins: [
          remarkStripMdxJs,
          remarkDemoteHeadings,
          ...(promoteHeadings ? [remarkPromoteHeadingLines] : []),
          remarkGfm,
          remarkToc,
        ],
        rehypePlugins: [rehypeHighlight],
      },
    });
  } catch (err) {
    console.error("Error compiling MDX, falling back to plain text:", err);
    try {
      // Plain Markdown (not MDX): keeps headings/paragraphs/lists, and stray
      // characters such as { or < can no longer break compilation.
      source = await serialize(markdownFromHtml(mdxString), {
        mdxOptions: {
          format: "md",
          remarkPlugins: [remarkDemoteHeadings, ...(promoteHeadings ? [remarkPromoteHeadingLines] : []), remarkGfm],
        },
      });
    } catch (fallbackError) {
      console.error("Plain-text MDX fallback also failed:", fallbackError);
    }
  }

  if (!source) {
    return (
      <div className="mdx-container space-y-4">
        {plainTextFromMdx(mdxString)
          .split(/\n{2,}/)
          .map((paragraph) => paragraph.trim())
          .filter(Boolean)
          .map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
      </div>
    );
  }

  return (
    <div className="mdx-container space-y-4">
      <MDXContent source={source} />
    </div>
  );
}
