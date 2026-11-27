import Link from "@/components/ClusterLink";
import { MapPin, Ticket, Youtube, ArrowLeft, ArrowRight, MessageCircle, Clock, CalendarDays, Navigation, ListOrdered } from "lucide-react";
import MDXContent from "@/components/MDXContent";
import YouTubeEmbed from "@/components/YouTubeEmbed";
import MapComponent from "@/components/Map";
import { Button } from "@/components/ui/button";
import { meta, PlacesToGoBlogs } from "@/type/placesToGo";
import { getImageUrl } from "@/lib/utils";
import { placeBlogPath } from "@/lib/links";
import { fetchPlaceToOneSubCategory } from "@/fetch/placesToGo";
import { compileArticle, type ArticleHeading } from "@/lib/place-article";
import { getT } from "@/lib/i18n/t";
import PlacesHero from "@/components/places/PlacesHero";
import PlaceCard, { excerpt } from "@/components/places/PlaceCard";
import PlaceTrips from "@/components/places/PlaceTrips";
import SectionHeading from "@/components/sections/SectionHeading";
import TouristAttractionSchema from "@/components/seo/TouristAttractionSchema";

const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "201030354067";

/**
 * Body typography: one colour (brand gold) for all text; emphasis comes from
 * weight, italics and underline, not from a second colour. (The site has no
 * Tailwind typography plugin.)
 */
const ARTICLE_TYPOGRAPHY = `
  [&_.mdx-container]:!gap-0
  [&_p]:my-5 [&_p]:!text-[1.0625rem] [&_p]:!font-normal [&_p]:!leading-[1.85] [&_p]:!text-primary md:[&_p]:!text-lg
  [&_h2]:mb-4 [&_h2]:mt-10 [&_h2]:scroll-mt-28 [&_h2]:border-t [&_h2]:border-border/60 [&_h2]:pt-8 [&_h2]:!text-[1.75rem] [&_h2]:!leading-tight md:[&_h2]:!text-[2rem]
  [&_h3]:mb-3 [&_h3]:mt-9 [&_h3]:scroll-mt-28 [&_h3]:!text-xl md:[&_h3]:!text-2xl
  [&_.mdx-container>h2:first-child]:mt-0 [&_.mdx-container>h2:first-child]:border-0 [&_.mdx-container>h2:first-child]:pt-0
  [&_ul]:my-5 [&_ul]:!list-disc [&_ul]:space-y-2 [&_ul]:pl-6 [&_ol]:my-5 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-6
  [&_li]:!list-[inherit] [&_li]:!text-[1.0625rem] [&_li]:!text-primary [&_li]:!font-normal [&_li]:marker:text-primary md:[&_li]:!text-lg
  [&_strong]:!font-bold [&_strong]:text-primary [&_b]:!font-bold [&_em]:italic [&_u]:underline [&_u]:decoration-primary/60 [&_u]:underline-offset-4
  [&_a]:font-semibold [&_a]:text-primary [&_a]:underline [&_a]:decoration-primary/60 [&_a]:underline-offset-4 hover:[&_a]:decoration-primary
  [&_blockquote]:my-6 [&_blockquote]:border-l-4 [&_blockquote]:border-primary [&_blockquote]:pl-5 [&_blockquote]:italic
  [&_img]:my-8 [&_img]:w-full [&_img]:rounded-2xl [&_img]:shadow-xl
  [&_table]:my-8 [&_table]:w-full [&_table]:border-collapse [&_table]:overflow-hidden [&_table]:rounded-2xl
  [&_th]:border [&_th]:border-primary/30 [&_th]:bg-primary/10 [&_th]:px-4 [&_th]:py-3 [&_th]:text-left [&_th]:font-bold [&_th]:text-primary
  [&_td]:border [&_td]:border-primary/20 [&_td]:px-4 [&_td]:py-3 [&_td]:align-top [&_td]:!font-normal [&_td]:text-primary [&_tr]:!bg-transparent [&_tr:nth-child(even)]:!bg-primary/5
  [&_span]:text-primary [&_div]:text-primary [&_code]:text-primary [&_pre]:whitespace-pre-wrap
`;

function TableOfContents({ headings }: { headings: ArticleHeading[] }) {
  return (
    <ol className="space-y-1 text-sm">
      {headings.map((h) => (
        <li key={h.id} className={h.depth > 2 ? "pl-4" : ""}>
          <a
            href={`#${h.id}`}
            className="block rounded-lg px-3 py-1.5 leading-snug text-primary/80 transition-colors hover:bg-primary/10 hover:text-primary hover:underline underline-offset-4"
          >
            {h.text}
          </a>
        </li>
      ))}
    </ol>
  );
}

/**
 * A single place (e.g. Karnak Temple). Built to be easy to read for people,
 * search engines and AI assistants: one h1, a short lead, an "At a glance"
 * fact list, a clean h2/h3 outline with jump links, a visible byline and
 * update date, and TouristAttraction + Article structured data.
 */
const IndexPagePlaceToGoBlog = async ({
  data,
  names,
  categoryHref,
  subCategoryHref,
  categorySlug,
  subCategorySlug,
  pageUrl,
  description,
}: {
  data: { data: PlacesToGoBlogs[]; meta: meta } | null;
  names: { category: string; subCategory: string; blog: string };
  categoryHref: string;
  subCategoryHref: string;
  categorySlug: string;
  subCategorySlug: string;
  /** Absolute canonical URL (for structured data). */
  pageUrl: string;
  /** Meta description, reused in structured data. */
  description: string;
}) => {
  const place = data?.data?.at(-1);
  if (!place) return <p className="p-12 text-center text-muted-foreground">Place not found</p>;

  const t = await getT();
  const title = place.title || names.blog;
  const heroImage = place.image ? getImageUrl(place.image) : null;
  const hasPrice = place.price !== undefined && place.price !== null;
  const priceLabel = hasPrice ? (Number(place.price) === 0 ? t("places.free") : `${t("places.from")} $${place.price}`) : null;
  const lat = Number(place.lat);
  const lng = Number(place.lng);
  const hasGeo = Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0);
  const mapsUrl = hasGeo ? `https://www.google.com/maps/search/?api=1&query=${lat},${lng}` : null;

  const article = await compileArticle(place.details as string);
  const minutes = Math.max(1, Math.round(article.wordCount / 220));
  const updated = place.updatedAt || place.createdAt;
  const updatedLabel = updated
    ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Cairo" }).format(new Date(updated))
    : null;
  const toc = article.headings.filter((h) => h.depth <= 3);
  const showToc = toc.filter((h) => h.depth === 2).length >= 3;

  // Other places in the same area (one request; a failure just hides the row).
  let nearby: PlacesToGoBlogs[] = [];
  try {
    const area = await fetchPlaceToOneSubCategory(subCategorySlug);
    nearby = ((area?.data?.at(-1)?.place_to_go_blogs || []) as PlacesToGoBlogs[])
      .filter((b) => b.documentId !== place.documentId)
      .slice(0, 3);
  } catch {}

  const whatsappText = encodeURIComponent(`Hi ZoeHoliday, I would like to visit ${title} (${names.category}).`);

  const facts: { icon: typeof MapPin; label: string; value: React.ReactNode }[] = [
    { icon: MapPin, label: t("places.where"), value: `${names.subCategory}, ${names.category}, Egypt` },
    ...(priceLabel ? [{ icon: Ticket, label: t("places.ticket"), value: priceLabel }] : []),
    ...(mapsUrl
      ? [
          {
            icon: Navigation,
            label: t("places.coordinates"),
            value: (
              <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="text-primary underline-offset-4 hover:underline">
                {lat.toFixed(4)}, {lng.toFixed(4)}
                <span className="sr-only"> ({t("places.openMaps")})</span>
              </a>
            ),
          },
        ]
      : []),
    { icon: Clock, label: t("places.reading"), value: t("places.minRead").replace("{n}", String(minutes)) },
  ];

  return (
    <>
      <TouristAttractionSchema
        name={title}
        description={description}
        url={pageUrl}
        image={heroImage && heroImage.startsWith("http") ? heroImage : undefined}
        locality={names.category}
        region={names.category}
        lat={hasGeo ? lat : null}
        lng={hasGeo ? lng : null}
        price={hasPrice ? Number(place.price) : null}
      />

      <PlacesHero
        image={heroImage}
        imageAlt={title}
        eyebrow={names.subCategory}
        title={title}
        subtitle={article.lead && article.lead.toLowerCase() !== title.toLowerCase() ? article.lead : null}
        crumbs={[
          { label: "Home", href: "/" },
          { label: "Places To Go", href: "/placesTogo" },
          { label: names.category, href: categoryHref },
          { label: names.subCategory, href: subCategoryHref },
          { label: title },
        ]}
      >
        <div className="mt-6 flex flex-wrap gap-2 text-sm">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-black/30 px-3.5 py-1.5 text-primary backdrop-blur-sm">
            <MapPin className="h-4 w-4 text-primary" aria-hidden />
            {names.subCategory}, {names.category}
          </span>
          {priceLabel && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-black/30 px-3.5 py-1.5 text-primary backdrop-blur-sm">
              <Ticket className="h-4 w-4 text-primary" aria-hidden />
              {t("places.entry")}: {priceLabel}
            </span>
          )}
        </div>
      </PlacesHero>

      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-10 px-4 py-10 sm:px-6 md:px-8 md:py-14 min-[1024px]:grid-cols-[minmax(0,1fr)_320px] min-[1024px]:gap-12">
        <article className="min-w-0 max-w-3xl">
          {/* Byline: who wrote it and how fresh it is (E-E-A-T, freshness) */}
          <div className="mb-8 flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-border/60 pb-6 text-sm text-primary [&_span]:text-primary">
            <span>{t("places.byline")}</span>
            {updatedLabel && (
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-4 w-4 text-primary" aria-hidden />
                {t("places.updated")} <time dateTime={new Date(updated as string).toISOString()}>{updatedLabel}</time>
              </span>
            )}
          </div>

          {/* At a glance: short, factual answers (easy to quote for search and AI) */}
          <section aria-labelledby="at-a-glance" className="mb-10 rounded-3xl border border-primary/25 bg-card/60 p-6 sm:p-7">
            <h2 id="at-a-glance" className="mb-5 !text-xl font-bold">
              {t("places.atGlance")}
            </h2>
            <dl className="grid grid-cols-1 gap-x-8 gap-y-5 md:grid-cols-2">
              {facts.map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex gap-3">
                  <Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-primary/70">{label}</dt>
                    <dd className="mt-1 text-base font-semibold text-primary">{value}</dd>
                  </div>
                </div>
              ))}
            </dl>
          </section>

          {/* Table of contents on phones/tablets (sidebar on wide screens) */}
          {showToc && (
            <details className="group mb-10 rounded-2xl border border-border/60 bg-card/40 min-[1024px]:hidden">
              <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-4 font-semibold text-primary [&::-webkit-details-marker]:hidden">
                <ListOrdered className="h-5 w-5 text-primary" aria-hidden />
                {t("places.onThisPage")}
                <span className="ml-auto text-primary transition-transform group-open:rotate-90" aria-hidden>
                  ›
                </span>
              </summary>
              <nav aria-label={t("places.onThisPage")} className="px-2 pb-4">
                <TableOfContents headings={toc} />
              </nav>
            </details>
          )}

          {/* The article itself (server-rendered: fully in the HTML crawlers receive) */}
          <div className={ARTICLE_TYPOGRAPHY}>
            <div className="mdx-container">
              {article.source ? <MDXContent source={article.source} /> : article.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
            </div>
          </div>

          {place.youtubeUrl && (
            <section className="mt-14 border-t border-border/60 pt-10" aria-labelledby="video-tour">
              <h2 id="video-tour" className="mb-5 flex items-center gap-3 !text-2xl font-bold">
                <Youtube className="h-6 w-6 text-primary" aria-hidden />
                {t("places.video")}
              </h2>
              <div className="overflow-hidden rounded-2xl border border-primary/20 shadow-2xl">
                <YouTubeEmbed videoUrl={place.youtubeUrl as string} />
              </div>
            </section>
          )}

          {hasGeo && (
            <section className="mt-14 border-t border-border/60 pt-10" aria-labelledby="location">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h2 id="location" className="flex items-center gap-3 !text-2xl font-bold">
                  <MapPin className="h-6 w-6 text-primary" aria-hidden />
                  {t("places.location")}
                </h2>
                {mapsUrl && (
                  <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
                    <Navigation className="h-4 w-4" aria-hidden />
                    {t("places.openMaps")}
                  </a>
                )}
              </div>
              <div className="h-[340px] overflow-hidden rounded-2xl border border-primary/20 shadow-2xl md:h-[420px]">
                <MapComponent title={title} lat={lat} lng={lng} />
              </div>
            </section>
          )}
        </article>

        <aside className="space-y-6 scrollbar-hide min-[1024px]:sticky min-[1024px]:top-24 min-[1024px]:max-h-[calc(100vh-7rem)] min-[1024px]:self-start min-[1024px]:overflow-y-auto min-[1024px]:pb-4">
          {showToc && (
            <nav aria-label={t("places.onThisPage")} className="hidden rounded-3xl border border-border/60 bg-card/40 p-4 min-[1024px]:block">
              <div className="mb-2 flex items-center gap-2 px-3 text-xs font-semibold uppercase tracking-[0.18em] text-primary/70">
                <ListOrdered className="h-4 w-4 text-primary" aria-hidden />
                {t("places.onThisPage")}
              </div>
              <TableOfContents headings={toc} />
            </nav>
          )}

          {/* Visit it with us */}
          <div className="rounded-3xl border border-primary/25 bg-card/80 p-6 shadow-xl backdrop-blur-sm sm:p-7">
            <h2 data-season-accent="heading" className="mb-2 !text-2xl font-bold">
              {t("places.visitTitle").replace("{name}", title)}
            </h2>
            <p className="mb-6 !text-sm leading-relaxed !text-primary">{t("places.visitText")}</p>
            <div className="flex flex-col gap-3">
              <Link href="/contact">
                <Button size="lg" data-season-accent="button" className="h-12 w-full gap-2 text-base font-semibold">
                  {t("home.sendInquiry")}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Button>
              </Link>
              <a
                href={`https://wa.me/${WHATSAPP_NUMBER}?text=${whatsappText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-md border border-[#25D366]/50 text-base font-semibold text-primary transition-colors hover:bg-[#25D366]/10"
              >
                <MessageCircle className="h-5 w-5 text-[#25D366]" aria-hidden />
                {t("home.whatsappCta")}
              </a>
            </div>
            <div className="mt-6 border-t border-border/60 pt-5">
              <Link href={subCategoryHref} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline underline-offset-4">
                <ArrowLeft className="h-4 w-4" aria-hidden />
                {t("places.backTo").replace("{name}", names.subCategory)}
              </Link>
            </div>
          </div>
        </aside>
      </div>

      {nearby.length > 0 && (
        <section className="!w-full bg-secondary/30 px-4 py-16 sm:px-6 sm:py-20 md:px-8">
          <div className="mx-auto max-w-7xl">
            <SectionHeading eyebrow={names.category} title={t("places.moreIn").replace("{name}", names.subCategory)} />
            <div className="flex flex-wrap justify-center gap-6 lg:gap-8">
              {nearby.map((b) => (
                <PlaceCard
                  key={b.id}
                  href={placeBlogPath(categorySlug, subCategorySlug, b)}
                  title={b.title}
                  image={getImageUrl(b.image)}
                  text={excerpt(b.details, 130, b.title)}
                  cta={t("places.explore")}
                  className="w-full md:w-[calc(50%-12px)] lg:w-[calc(33.333%-22px)]"
                />
              ))}
            </div>
          </div>
        </section>
      )}

      <PlaceTrips name={names.category} />
    </>
  );
};

export default IndexPagePlaceToGoBlog;
