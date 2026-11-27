"use client";

import { Globe } from "lucide-react";
import { CLUSTER_COOKIE, CLUSTER_COOKIE_MAX_AGE, clusterPath, GLOBAL_SLUG, stripClusterPrefix } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";
import { useCluster, useClusterOptions, useT } from "./ClusterProvider";

/**
 * Country/language picker (navbar + footer). Remembers the choice in the
 * zh_cluster cookie and opens the same page in the chosen cluster.
 */
export default function ClusterSwitcher({ className, compact = false }: { className?: string; compact?: boolean }) {
  const current = useCluster();
  const options = useClusterOptions();
  const t = useT();
  if (options.length === 0) return null;

  const onChange = (slug: string) => {
    if (slug === current.slug) return;
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${CLUSTER_COOKIE}=${slug}; Path=/; Max-Age=${CLUSTER_COOKIE_MAX_AGE}; SameSite=Lax${secure}`;
    const { pathname, search, hash } = window.location;
    const bare = stripClusterPrefix(pathname, options.map((o) => o.slug));
    window.location.assign(`${clusterPath(slug, bare)}${search}${hash}`);
  };

  return (
    <label className={cn("relative inline-flex items-center gap-1.5 text-sm text-foreground/80", className)}>
      <Globe className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="sr-only">{t("switcher.label")}</span>
      <select
        aria-label={t("switcher.label")}
        value={current.slug}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "cursor-pointer rounded-full border border-border/50 bg-background/60 py-1 pl-2 pr-6 text-sm hover:border-primary/50 focus:outline-none focus:ring-2 focus:ring-primary/40",
          compact && "max-w-[7.5rem]"
        )}
      >
        <option value={GLOBAL_SLUG}>{t("switcher.global")}</option>
        {options.map((o) => (
          <option key={o.slug} value={o.slug} lang={o.language}>
            {o.name}
          </option>
        ))}
      </select>
    </label>
  );
}
