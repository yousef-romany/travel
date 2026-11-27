"use client";

import NextLink from "next/link";
import { forwardRef, type ComponentProps } from "react";
import { clusterPath, isNonPagePath } from "@/lib/i18n/config";
import { useClusterSlug } from "./ClusterProvider";

type LinkProps = ComponentProps<typeof NextLink>;

export function localizeHref(href: LinkProps["href"], slug: string): LinkProps["href"] {
  if (typeof href === "string") {
    return href.startsWith("/") && !isNonPagePath(href) ? clusterPath(slug, href) : href;
  }
  if (href && typeof href === "object" && typeof href.pathname === "string") {
    const pathname = href.pathname;
    return pathname.startsWith("/") && !isNonPagePath(pathname) ? { ...href, pathname: clusterPath(slug, pathname) } : href;
  }
  return href;
}

/** next/link that keeps internal links inside the current cluster (/de/...). */
const ClusterLink = forwardRef<HTMLAnchorElement, LinkProps>(function ClusterLink({ href, ...rest }, ref) {
  const slug = useClusterSlug();
  return <NextLink ref={ref} href={localizeHref(href, slug)} {...rest} />;
});

export default ClusterLink;
