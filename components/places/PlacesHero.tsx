import Image from "next/image";
import Link from "@/components/ClusterLink";
import { ChevronRight } from "lucide-react";

export interface Crumb {
  label: string;
  href?: string;
}

const isRealImage = (src?: string | null) => !!src && !src.startsWith("/placeholder");

/**
 * Photo header shared by every Places to Go level: the breadcrumb sits on the
 * photo (no separate coloured bar), then eyebrow, title and intro.
 */
export default function PlacesHero({
  image,
  imageAlt = "",
  eyebrow,
  title,
  subtitle,
  crumbs,
  size = "lg",
  children,
}: {
  image?: string | null;
  imageAlt?: string;
  eyebrow?: string;
  title: string;
  subtitle?: string | null;
  crumbs: Crumb[];
  size?: "lg" | "md";
  children?: React.ReactNode;
}) {
  return (
    <section
      data-season-accent="hero"
      className={`relative isolate flex w-full flex-col overflow-hidden bg-neutral-950 text-primary ${
        size === "lg" ? "min-h-[62vh] md:min-h-[70vh]" : "min-h-[46vh] md:min-h-[54vh]"
      }`}
    >
      {isRealImage(image) && (
        <Image src={image as string} alt={imageAlt} fill priority sizes="100vw" className="-z-10 object-cover" />
      )}
      {/* Readable text on any photo: a dark band behind the breadcrumb, and a
          near-solid dark base behind the title and intro. */}
      <div className="absolute inset-x-0 top-0 -z-10 h-28 bg-gradient-to-b from-black/80 to-transparent" aria-hidden />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-[78%] bg-gradient-to-t from-black via-black/85 to-transparent" aria-hidden />
      <div className="absolute inset-0 -z-10 bg-black/20" aria-hidden />

      <nav aria-label="Breadcrumb" className="mx-auto w-full max-w-7xl px-4 pt-5 sm:px-6 md:px-8">
        <ol className="flex flex-wrap items-center gap-1 text-xs text-primary sm:text-sm">
          {crumbs.map((c, i) => {
            const last = i === crumbs.length - 1;
            return (
              <li key={i} className="flex items-center gap-1">
                {c.href && !last ? (
                  <Link href={c.href} className="transition-colors hover:text-primary hover:underline underline-offset-4">
                    {c.label}
                  </Link>
                ) : (
                  <span aria-current={last ? "page" : undefined} className={last ? "font-semibold text-primary" : ""}>
                    {c.label}
                  </span>
                )}
                {!last && <ChevronRight className="h-3.5 w-3.5 text-primary/70" aria-hidden />}
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="mx-auto mt-auto w-full max-w-7xl px-4 pb-10 pt-16 sm:px-6 md:px-8 md:pb-14">
        {eyebrow && (
          <span className="mb-3 inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-primary">
            {eyebrow}
            <span className="h-px w-8 bg-primary/70" aria-hidden />
          </span>
        )}
        <h1 className="max-w-4xl text-4xl font-bold leading-[1.08] text-primary [text-shadow:0_2px_4px_rgba(0,0,0,0.9),0_4px_24px_rgba(0,0,0,0.8)] sm:text-5xl md:text-6xl">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-primary [text-shadow:0_1px_3px_rgba(0,0,0,0.95),0_2px_14px_rgba(0,0,0,0.8)] sm:text-lg">
            {subtitle}
          </p>
        )}
        {children}
      </div>
    </section>
  );
}
