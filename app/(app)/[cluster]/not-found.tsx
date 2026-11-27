import type { Metadata } from "next";
import NotFoundContent, { notFoundMetadata } from "@/components/NotFoundContent";

// 404s inside a cluster keep its navbar, footer and language.
export const metadata: Metadata = notFoundMetadata;

export default function ClusterNotFound() {
  return <NotFoundContent />;
}
