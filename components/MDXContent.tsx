"use client";

import { MDXRemote, type MDXRemoteSerializeResult } from "next-mdx-remote";

/**
 * Renders MDX that was already compiled on the server (see MDXServerRenderer).
 * MDXRemote renders synchronously, so the content is part of the SSR HTML.
 */
export default function MDXContent({ source }: { source: MDXRemoteSerializeResult }) {
  return <MDXRemote {...source} />;
}
