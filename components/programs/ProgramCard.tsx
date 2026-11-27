import Link from "@/components/ClusterLink";
import Image from "next/image";
import { Star, Clock, MapPin, ArrowRight } from "lucide-react";
import { programPath } from "@/lib/links";
import { getImageUrl } from "@/lib/utils";

export interface ProgramCardData {
  id: number;
  documentId: string;
  slug?: string;
  title: string;
  descraption?: string;
  overView?: string;
  price: number;
  duration?: number;
  rating?: number;
  Location?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  images?: any[];
  status?: string;
}

/** Trip card used on the homepage and the destination pages (whole card is the link). */
export default function ProgramCard({
  program,
  priority = false,
  className = "",
  footer,
}: {
  program: ProgramCardData;
  priority?: boolean;
  className?: string;
  /** Extra actions under the price (kept clickable above the card-wide link). */
  footer?: React.ReactNode;
}) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const cover = program.images?.[0] ? getImageUrl(program.images[0] as any) : null;
  const days = Number(program.duration) || 0;
  return (
    <article
        data-season-accent="card"
      className={`group relative flex flex-col overflow-hidden rounded-3xl border border-border/60 bg-card shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-xl ${className}`}
    >
      {/* One cover image at a fixed ratio: no layout jump, no carousel to load */}
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        {cover ? (
          <Image
            src={cover}
            alt={program.title}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1440px) 50vw, 33vw"
            priority={priority}
            className="object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <MapPin className="h-10 w-10 text-muted-foreground/30" aria-hidden />
          </div>
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/45 to-transparent" aria-hidden />

        {program.status && program.status !== "normal" && program.status !== "unspecified" && (
          <span className="absolute left-3 top-3 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground shadow">
            {program.status === "best-seller" ? "Best Seller" :
              program.status === "new" ? "New" :
                program.status === "popular" ? "Popular" : "Limited Offer"}
          </span>
        )}
        {program.rating ? (
          <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-xs font-semibold text-primary backdrop-blur-sm">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden />
            {Number(program.rating).toFixed(1)}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="mb-2 flex flex-wrap items-center gap-2 text-xs font-medium text-primary">
          {program.Location && (
            <span className="flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-primary">
              <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden />
              {program.Location}
            </span>
          )}
          <span className="flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-primary">
            <Clock className="h-3.5 w-3.5 text-primary" aria-hidden />
            {days > 0 ? `${days} ${days === 1 ? "Day" : "Days"}` : "Flexible"}
          </span>
        </div>

        <h3 className="mb-2 line-clamp-2 text-xl font-bold leading-snug text-primary sm:text-2xl">
          {/* The title link covers the whole card */}
          <Link href={programPath(program)} className="after:absolute after:inset-0 after:content-['']">
            {program.title}
          </Link>
        </h3>
        <p className="mb-5 line-clamp-2 text-sm leading-relaxed text-primary">
          {program.descraption || program.overView || ""}
        </p>

        <div className="mt-auto flex items-end justify-between gap-4 border-t border-border/60 pt-4">
          <div>
            <span className="block text-xs text-primary">From</span>
            <span className="text-2xl font-bold tabular-nums text-primary sm:text-3xl">${program.price}</span>
            <span className="text-xs text-primary"> / person</span>
          </div>
          <span className="relative inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors group-hover:bg-primary/90">
            View trip
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </span>
        </div>
        {footer && <div className="relative z-10 mt-3">{footer}</div>}
      </div>
    </article>
  );
}
