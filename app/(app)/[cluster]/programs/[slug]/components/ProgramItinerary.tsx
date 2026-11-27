import Image from "next/image";
import Link from "@/components/ClusterLink";
import ScrollRow from "@/components/ScrollRow";
import { ArrowRight, MapPin } from "lucide-react";
import { getImageUrl } from "@/lib/utils";
import { placeBlogPath, placeSubCategoryPath } from "@/lib/links";
import { excerpt } from "@/components/places/PlaceCard";
import type { ContentStep } from "@/type/programs";

type Blog = { title?: string; slug?: string; documentId?: string; details?: string; image?: ContentStep["image"] };
type AreaWithBlogs = NonNullable<ContentStep["place_to_go_subcategories"]>[number] & { place_to_go_blogs?: Blog[] };

const norm = (s?: string) => (s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/**
 * Where a stop lives in Places to Go: its area (subcategory) and, when one of
 * the area's articles is about this stop ("Karnak Temple"), that article.
 */
export function stopPlace(step: ContentStep): {
  name: string;
  href: string | null;
  article: { href: string; text: string; image: ContentStep["image"] | null } | null;
} {
  const sub = step.place_to_go_subcategories?.at(-1) as AreaWithBlogs | undefined;
  const main = sub?.place_to_go_categories?.at(0);
  const areaHref = sub && main ? placeSubCategoryPath(main, sub) : null;

  let article: { href: string; text: string; image: ContentStep["image"] | null } | null = null;
  const title = norm(step.title);
  const stripTitle = (body: string, name: string) =>
    body.replace(new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*[:\\-–—]?\\s*`, "i"), "").replace(/^[\s,;:–—-]+/, "");
  // Itinerary steps are Places to Go articles themselves: link straight to it.
  if (sub && main && step.slug) {
    return {
      name: sub.categoryName || "",
      href: areaHref,
      article: { href: placeBlogPath(main, sub, step), text: stripTitle(excerpt(step.details, 260), step.title), image: step.image || null },
    };
  }
  if (sub && main && title) {
    const blog =
      sub.place_to_go_blogs?.find((b: Blog) => norm(b.title) === title) ||
      sub.place_to_go_blogs?.find((b: Blog) => norm(b.title).includes(title) || title.includes(norm(b.title)));
    if (blog?.title) {
      // The article often opens by repeating its title ("Karnak Temple: …").
      const body = stripTitle(excerpt(blog.details, 260, blog.title), blog.title);
      article = { href: placeBlogPath(main, sub, blog), text: body, image: blog.image || null };
    }
  }
  return { name: sub?.categoryName || "", href: areaHref, article };
}

/**
 * "Places you'll visit": the trip's stops as a row of photo cards (swipe on
 * phones, scroll on desktop), each linked to its Places to Go article, with
 * a short summary that stays in the HTML for search engines.
 */
export function ProgramStops({ steps, moreLabel }: { steps: ContentStep[]; moreLabel: string }) {
  if (!steps?.length) return null;

  return (
    <ScrollRow className="-mx-4 snap-x snap-mandatory overflow-x-auto px-4 pb-3 scrollbar-hide sm:mx-0 sm:px-0">
    <ol className="flex gap-4">
      {steps.map((step, index) => {
        const place = stopPlace(step);
        const image = step.image || step.imageUrl || place.article?.image || step.place_to_go_subcategories?.at(0)?.image || null;
        const imageUrl = image ? getImageUrl(image) : null;
        const hasImage = !!imageUrl && !imageUrl.startsWith("/placeholder");
        const text = step.description?.trim() || place.article?.text || "";
        const href = place.article?.href || place.href;

        return (
          <li key={index} className="group relative flex w-[72%] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-primary/20 bg-card/60 transition-colors hover:border-primary/50 sm:w-[260px]">
            <div className="relative aspect-[4/3] overflow-hidden bg-muted">
              {hasImage && (
                <Image src={imageUrl as string} alt={step.title} fill sizes="260px" className="object-cover transition-transform duration-700 group-hover:scale-105" />
              )}
              <span className="absolute left-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground shadow">
                {index + 1}
              </span>
            </div>
            <div className="flex flex-1 flex-col p-4">
              <h3 className="!text-base font-bold leading-snug">
                {href ? (
                  <Link href={href} className="[font-family:inherit] after:absolute after:inset-0 after:content-['']">
                    {step.title}
                  </Link>
                ) : (
                  step.title
                )}
              </h3>
              {place.name && (
                <span className="mt-1 flex items-center gap-1 text-[0.7rem] font-semibold uppercase tracking-[0.1em] text-primary/70">
                  <MapPin className="h-3 w-3" aria-hidden />
                  {place.name}
                </span>
              )}
              {text && <p className="mt-2 line-clamp-3 !text-sm !leading-relaxed">{text}</p>}
              {href && (
                <span className="mt-auto inline-flex items-center gap-1 pt-3 text-xs font-semibold text-primary">
                  {moreLabel.replace(/\s*\{name\}/, "")}
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </span>
              )}
            </div>
          </li>
        );
      })}
    </ol>
    </ScrollRow>
  );
}
