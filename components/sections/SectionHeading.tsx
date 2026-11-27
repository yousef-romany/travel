/**
 * One heading style for every homepage section: a small gold eyebrow, a
 * Playfair title (decorated by seasonal themes) and an optional subtitle.
 */
export default function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = "center",
  className = "",
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  align?: "center" | "left";
  className?: string;
}) {
  const centered = align === "center";
  return (
    <div className={`mb-10 flex flex-col sm:mb-14 ${centered ? "items-center text-center" : "items-start text-left"} ${className}`}>
      <span className="mb-4 inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-primary">
        {centered && <span className="h-px w-8 bg-gradient-to-r from-transparent to-primary/70" aria-hidden />}
        {eyebrow}
        <span className="h-px w-8 bg-gradient-to-l from-transparent to-primary/70" aria-hidden />
      </span>
      <h2 data-season-accent="heading" className="max-w-3xl text-3xl font-bold leading-tight text-primary sm:text-4xl md:text-5xl">
        {title}
      </h2>
      {subtitle && (
        <p className={`mt-4 max-w-2xl text-base leading-relaxed text-primary sm:text-lg ${centered ? "mx-auto" : ""}`}>
          {subtitle}
        </p>
      )}
    </div>
  );
}
