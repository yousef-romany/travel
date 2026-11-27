import Image from "next/image";
import Link from "@/components/ClusterLink";
import { ArrowRight, MapPin } from "lucide-react";

/** Plain-text excerpt from CMS markdown / HTML. */
export function excerpt(text?: string | null, max = 160, title?: string): string {
  if (!text) return "";
  const plain = text
    .replace(/<[^>]*>/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#*_>`~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  // Articles often open by repeating their title; the card already shows it.
  let body = plain;
  if (title) {
    const t = title.trim().toLowerCase();
    if (t && body.toLowerCase().startsWith(t)) body = body.slice(t.length).replace(/^[\s:,;.\-–—|]+/, "");
  }
  return body.length > max ? `${body.slice(0, max).replace(/\s+\S*$/, "")}…` : body;
}

const isRealImage = (src?: string | null) => !!src && !src.startsWith("/placeholder");

/**
 * Card for a destination, area or place. "tall" puts the text on the photo
 * (destination grid); "standard" has the text under the photo.
 */
export default function PlaceCard({
  href,
  title,
  image,
  text,
  meta,
  cta,
  variant = "standard",
  className = "",
  sizes = "(max-width: 768px) 85vw, (max-width: 1440px) 45vw, 30vw",
}: {
  href: string;
  title: string;
  image?: string | null;
  text?: string;
  meta?: string;
  cta?: string;
  variant?: "tall" | "standard";
  className?: string;
  sizes?: string;
}) {
  if (variant === "tall") {
    return (
      <article
        className={`group relative isolate flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-3xl border border-border/40 bg-muted shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl ${className}`}
      >
        {isRealImage(image) && (
          <Image src={image as string} alt={title} fill sizes={sizes} className="-z-10 object-cover transition-transform duration-700 group-hover:scale-105" />
        )}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/90 via-black/30 to-transparent" aria-hidden />
        {meta && (
          <span className="absolute left-4 top-4 rounded-full bg-black/55 px-3 py-1 text-xs font-semibold text-primary backdrop-blur-sm">
            {meta}
          </span>
        )}
        <div className="p-6">
          <h3 className="mb-2 text-2xl font-bold text-primary sm:text-3xl">
            <Link href={href} className="after:absolute after:inset-0 after:content-['']">
              {title}
            </Link>
          </h3>
          {text && <p className="mb-4 line-clamp-2 text-sm leading-relaxed text-primary">{text}</p>}
          {cta && (
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
              {cta}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </span>
          )}
        </div>
      </article>
    );
  }

  return (
    <article
      className={`group relative flex flex-col overflow-hidden rounded-3xl border border-border/60 bg-card shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-xl ${className}`}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        {isRealImage(image) ? (
          <Image src={image as string} alt={title} fill sizes={sizes} className="object-cover transition-transform duration-700 group-hover:scale-105" />
        ) : (
          <div className="flex h-full items-center justify-center">
            <MapPin className="h-10 w-10 text-muted-foreground/30" aria-hidden />
          </div>
        )}
        {meta && (
          <span className="absolute left-3 top-3 rounded-full bg-black/55 px-3 py-1 text-xs font-semibold text-primary backdrop-blur-sm">
            {meta}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <h3 className="mb-2 line-clamp-2 text-xl font-bold leading-snug text-primary">
          <Link href={href} className="after:absolute after:inset-0 after:content-['']">
            {title}
          </Link>
        </h3>
        {text && <p className="mb-5 line-clamp-3 text-sm leading-relaxed text-primary">{text}</p>}
        {cta && (
          <span className="mt-auto inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
            {cta}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </span>
        )}
      </div>
    </article>
  );
}
