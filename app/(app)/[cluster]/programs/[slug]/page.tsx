import { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { fetchProgramOne, fetchProgramsList } from "@/fetch/programs";
import { programBookPath, programPath } from "@/lib/links";
import { hasPackagePricing, startingPrice } from "@/lib/package-pricing";
import PackagePriceTable from "@/components/programs/PackagePriceTable";
import AccommodationOptions from "@/components/programs/AccommodationOptions";
import MarkdownRenderer from "@/components/MarkdownRenderer";
import { Clock, MapPin, Check, X, Star, Navigation, Flag, Timer, Ticket, Users, ChevronRight } from "lucide-react";
import Link from "@/components/ClusterLink";
import { getImageUrl } from "@/lib/utils";
import TourPackageSchema from "@/components/seo/TourPackageSchema";
import BreadcrumbSchema from "@/components/seo/BreadcrumbSchema";
import ProgramFAQGenerator from "@/components/seo/ProgramFAQGenerator";
import ImageObjectSchema from "@/components/seo/ImageObjectSchema";
import { programOffer } from "@/lib/program-offer";
import { programForClient } from "@/lib/program-client";
import { fetchProgramTestimonials } from "@/fetch/testimonials";
import { ContentStep } from "@/type/programs";
import { ProgramGallery, type GalleryImage } from "./components/ProgramGallery";
import { ProgramBookingCard } from "./components/ProgramBookingCard";
import { ProgramReviewsSection } from "./components/ProgramReviewsSection";
import { ProgramTracking } from "./components/ProgramTracking";
import { ProgramMobileAction } from "./components/ProgramMobileAction";
import { ProgramStops, stopPlace } from "./components/ProgramItinerary";
import { ProgramDays, splitOverview } from "./components/ProgramDays";
import PlaceTrips from "@/components/places/PlaceTrips";
import { excerpt } from "@/components/places/PlaceCard";
import { DEFAULT_OG_IMAGE, metaDescription, SITE_URL } from "@/lib/seo-config";
import { localPath, setPageCluster } from "@/lib/i18n/request-store";
import { getT } from "@/lib/i18n/t";
import { canonicalPathFor, clusterSeo } from "@/lib/i18n/seo";

type Props = {
  params: Promise<{ slug: string }>;
};

async function baseMetadata({ params }: Props): Promise<Metadata> {
  try {
    const resolvedParams = await params;
    const identifier = decodeURIComponent(resolvedParams.slug);
    const data = await fetchProgramOne(identifier);
    const program = data?.data?.at(0);

    if (!program) {
      return {
        title: "Program Not Found",
        description: "The requested program could not be found.",
        robots: { index: false, follow: false },
      };
    }

    const firstImage = program.images?.[0];
    const imageUrl = firstImage?.image || firstImage?.url || DEFAULT_OG_IMAGE;
    const fullImageUrl = imageUrl.startsWith("http")
      ? imageUrl
      : `${process.env.NEXT_PUBLIC_STRAPI_URL}${imageUrl}`;
    const description = metaDescription(
      program.descraption || program.overView,
      `Explore ${program.title}, a ${program.duration}-day Egypt tour in ${program.Location} with local guides and flexible booking.`,
    );

    return {
      title: program.title,
      description,
      keywords: [
        program.title,
        `${program.Location} tour`,
        "Egypt travel",
        "Egypt tour package",
        `${program.duration} days Egypt`,
        "Egyptian vacation",
        program.Location,
      ],
      openGraph: {
        title: `${program.title} | ZoeHoliday`,
        description,
        type: "website",
        url: `${SITE_URL}${programPath(program)}`,
        images: [
          {
            url: fullImageUrl,
            width: 1200,
            height: 630,
            alt: program.title,
          },
        ],
      },
      twitter: {
        card: "summary_large_image",
        title: `${program.title} | ZoeHoliday`,
        description,
        images: [fullImageUrl],
      },
      alternates: {
        canonical: `${SITE_URL}${programPath(program)}`,
      },
    };
  } catch (error) {
    console.error("Error generating metadata:", error);
    return {
      title: "Egypt Tour Program",
      description: "Explore amazing Egypt tour programs with zoeholidays.",
      robots: { index: false, follow: false },
    };
  }
}

// Generate static params for popular programs (improves SEO and performance)
export async function generateStaticParams() {
  try {
    const { data } = await fetchProgramsList(50);

    if (!data || !Array.isArray(data)) {
      return [];
    }

    return data.map((program) => ({
      slug:
        program.slug ||
        program.documentId ||
        encodeURIComponent(program.title || ""),
    }));
  } catch (error) {
    console.error("Error generating static params:", error);
    return [];
  }
}

// Revalidate program details page every 30 minutes
export const revalidate = 1800; // 30 minutes in seconds

/**
 * CMS overviews often put every "Day 2: …" / "Optional tour: …" on its own
 * line without a blank line, so Markdown runs them into one block. Give each
 * its own paragraph, and drop a first line that only repeats the title.
 */
function readableOverview(text?: string | null, title?: string): string {
  if (!text) return "";
  let out = text.replace(/\r\n/g, "\n").replace(/\n(?!\n)/g, "\n\n");
  const first = out.split("\n")[0].replace(/[*#_\s]/g, "").toLowerCase();
  if (title && first === title.replace(/[*#_\s]/g, "").toLowerCase()) out = out.slice(out.indexOf("\n")).trimStart();
  return out;
}

export default async function ProgramPage({ params }: Props) {
  await setPageCluster(params);
  const t = await getT();
  const resolvedParams = await params;
  const identifier = decodeURIComponent(resolvedParams.slug);

  let data: Awaited<ReturnType<typeof fetchProgramOne>> | null = null;
  try {
    data = await fetchProgramOne(identifier);
  } catch {
    data = null;
  }

  const program = data?.data?.at(0);

  if (!program) {
    notFound();
  }

  // Legacy URLs (/programs/<documentId> or /programs/<title>) become the
  // canonical slug URL with a permanent redirect so link equity is preserved.
  const canonicalPath = programPath(program);
  if (canonicalPath !== `/programs/${identifier}`) {
    permanentRedirect(localPath(canonicalPath));
  }

  // Testimonials are keyed on documentId, never on the URL identifier.
  const testimonials = await fetchProgramTestimonials(program.documentId).catch(
    () => ({ data: [], meta: { pagination: { total: 0 } } })
  );

  const firstImageObj = program.images?.[0];
  const imageUrl = firstImageObj?.imageUrl
    ? getImageUrl(firstImageObj.imageUrl)
    : (firstImageObj ? getImageUrl(firstImageObj as any) : "/placeholder.svg");


  // Slim copy for client components (no nested article bodies), see programForClient.
  const clientProgram = programForClient(program);

  const days = Number(program.duration) || 1;
  const durationLabel =
    program.tripType === "single-day" || days === 1 ? `1 ${t("program.day")}` : `${days} ${t("program.days")}`;
  const fromPrice = Number(hasPackagePricing(program) ? startingPrice(program) ?? program.price : program.price) || 0;
  const hasReviews = (testimonials?.data?.length ?? 0) > 0;

  const facts: { icon: typeof Clock; label: string; value: string }[] = [
    { icon: Clock, label: t("program.duration"), value: durationLabel },
    { icon: MapPin, label: t("program.where"), value: program.Location || "Egypt" },
    ...(program.startTime && program.endTime ? [{ icon: Timer, label: t("program.time"), value: `${program.startTime} – ${program.endTime}` }] : []),
    ...(program.meetingPoint ? [{ icon: Navigation, label: t("program.meetingPoint"), value: program.meetingPoint }] : []),
    ...(program.departureLocation ? [{ icon: Flag, label: t("program.startsIn"), value: program.departureLocation }] : []),
    ...(program.returnLocation ? [{ icon: Flag, label: t("program.endsIn"), value: program.returnLocation }] : []),
    ...(fromPrice > 0 ? [{ icon: Ticket, label: t("program.priceFrom"), value: `${t("program.from")} $${fromPrice.toLocaleString("en-US")} ${t("program.perPerson")}` }] : []),
    ...(Number(program.rating) > 0 ? [{ icon: Star, label: t("program.rating"), value: `${Number(program.rating).toFixed(1)} / 5` }] : []),
  ];

  const gallery: GalleryImage[] = (program.images || [])
    .map((img: { imageUrl?: string } & Record<string, unknown>, i: number) => ({
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      src: img?.imageUrl ? getImageUrl(img.imageUrl as string) : getImageUrl(img as any),
      alt: i === 0 ? program.title : `${program.title} – photo ${i + 1}`,
    }))
    .filter((img: GalleryImage) => img.src && !img.src.startsWith("/placeholder"));

  const bookingLabels = {
    from: t("program.from"),
    perPerson: t("program.perPerson"),
    inquireBook: t("program.inquireBook"),
    whatsapp: t("program.whatsapp"),
    priceNote: t("program.priceNote"),
    reassure: [t("program.reassure1"), t("program.reassure2"), t("program.reassure3"), t("program.reassure4")],
  };

  const overview = splitOverview(program.overView, program.title);

  // Facts already shown in the strip above are not repeated here.
  const goodToKnow = facts.filter((f) => [t("program.time"), t("program.meetingPoint"), t("program.startsIn"), t("program.endsIn")].includes(f.label));

  // Structured-data URLs follow the canonical (/de/... only when translated).
  const [schemaHome, schemaPrograms, schemaProgram] = await Promise.all([
    canonicalPathFor("/"),
    canonicalPathFor("/programs"),
    canonicalPathFor(programPath(program)),
  ]);

  return (
    <>
      {/* Client-only tracking component */}
      <ProgramTracking program={clientProgram} />

      {/* Server-rendered structured data */}
      <TourPackageSchema
        name={program.title || "Egypt Tour"}
        description={program.descraption || program.overView || "Discover Egypt"}
        image={imageUrl}
        offer={programOffer(program)}
        duration={Number(program.duration) || 1}
        location={program.Location || "Egypt"}
        stops={(program.content_steps || []).map((step: ContentStep) => ({
          name: step.title,
          url: stopPlace(step).article?.href || stopPlace(step).href || undefined,
          description: step.description || undefined,
        }))}
        // Reviews and their aggregate live in this one TouristTrip node (a
        // second node from ReviewSchema duplicated the entity).
        reviews={(testimonials?.data || []).map((testimonial) => ({
          author: testimonial.reviewerName || testimonial.user?.profile?.firstName || testimonial.user?.username || "Anonymous",
          rating: Number(testimonial.rating),
          reviewBody: testimonial.comment,
          datePublished: testimonial.reviewDate || testimonial.createdAt,
        }))}
        url={schemaProgram}
      />
      <BreadcrumbSchema
        items={[
          { name: "Home", item: schemaHome },
          { name: "Programs", item: schemaPrograms },
          { name: program.title || "Egypt Tour", item: schemaProgram },
        ]}
      />
      {/* Image SEO */}
      {imageUrl && imageUrl !== "/placeholder.svg" && (
        <ImageObjectSchema
          url={imageUrl}
          name={program.title || "Egypt Tour"}
          caption={`${program.title} - ${program.duration} Days Tour in ${program.Location}`}
          description={program.descraption || program.overView}
          width={1200}
          height={630}
        />
      )}
      <div className="mx-auto w-full max-w-7xl px-4 pt-6 sm:px-6 md:px-8">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-5">
          <ol className="flex flex-wrap items-center gap-1 text-xs text-primary/70 sm:text-sm">
            <li><Link href="/" className="text-primary/70 hover:text-primary hover:underline underline-offset-4">Home</Link></li>
            <li aria-hidden><ChevronRight className="h-3.5 w-3.5" /></li>
            <li><Link href="/programs" className="text-primary/70 hover:text-primary hover:underline underline-offset-4">Programs</Link></li>
            <li aria-hidden><ChevronRight className="h-3.5 w-3.5" /></li>
            <li aria-current="page" className="font-semibold text-primary">{program.title}</li>
          </ol>
        </nav>

        {/* Title on a plain background: always readable */}
        <header className="mb-6">
          <h1 data-season-accent="heading" className="max-w-4xl text-3xl font-bold leading-tight sm:text-4xl md:text-5xl">
            {program.title}
          </h1>
          <ul className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold text-primary">
            {Number(program.rating) > 0 && (
              <li className="flex items-center gap-1.5"><Star className="h-4 w-4 fill-primary" aria-hidden />{Number(program.rating).toFixed(1)} / 5</li>
            )}
            <li className="flex items-center gap-1.5"><MapPin className="h-4 w-4" aria-hidden />{program.Location || "Egypt"}</li>
            <li className="flex items-center gap-1.5"><Clock className="h-4 w-4" aria-hidden />{durationLabel}</li>
            <li className="flex items-center gap-1.5"><Users className="h-4 w-4" aria-hidden />{t("program.privateTour")}</li>
          </ul>
        </header>

        <ProgramGallery images={gallery} title={program.title} viewAllLabel={t("program.viewPhotos")} />
      </div>

      {/* Two columns from 1024px (this project's lg breakpoint is 1440px) */}
      <div className="mx-auto mb-[76px] grid w-full max-w-7xl grid-cols-1 gap-10 px-4 py-8 sm:px-6 md:mb-0 md:px-8 md:py-10 min-[1024px]:grid-cols-[minmax(0,1fr)_360px] min-[1024px]:gap-12">
        <article className="min-w-0 space-y-12">
          {/* Highlights strip */}
          <section aria-label={t("program.highlights")} className="grid grid-cols-2 divide-primary/15 overflow-hidden rounded-2xl border border-primary/20 bg-card/50 md:grid-cols-4 md:divide-x">
            {facts.slice(0, 4).map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-start gap-3 p-4">
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
                <div className="min-w-0">
                  <div className="text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-primary/70">{label}</div>
                  <div className="mt-0.5 text-sm font-semibold leading-snug text-primary">{value}</div>
                </div>
              </div>
            ))}
          </section>

          {/* Short intro */}
          <section id="overview" aria-labelledby="overview-title" className="scroll-mt-28">
            <h2 id="overview-title" className="mb-3 !text-2xl font-bold md:!text-3xl">{t("program.about")}</h2>
            {program.descraption && <p className="!text-lg !leading-relaxed">{program.descraption}</p>}
            {overview.intro && overview.days.length > 0 && (
              <MarkdownRenderer className="mt-4 text-base leading-relaxed [&_p]:mb-3 [&_p]:!leading-[1.8] [&_p]:!text-primary/90 [&_strong]:!font-bold [&_strong]:!text-primary">
                {overview.intro}
              </MarkdownRenderer>
            )}
            {overview.days.length === 0 && program.overView && (
              <MarkdownRenderer className="mt-4 text-base leading-relaxed [&_li]:!text-primary [&_p]:mb-4 [&_p]:!leading-[1.8] [&_p]:!text-primary/90 [&_strong]:!font-bold [&_strong]:!text-primary">
                {readableOverview(program.overView, program.title)}
              </MarkdownRenderer>
            )}
          </section>

          {/* Phones / tablets: the buy box here (the sidebar starts at 1024px) */}
          <div className="min-[1024px]:hidden">
            <ProgramBookingCard program={clientProgram} labels={bookingLabels} />
          </div>

          {overview.days.length > 0 && (
            <section id="itinerary" aria-labelledby="days-title" className="scroll-mt-28">
              <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
                <h2 id="days-title" className="!text-2xl font-bold md:!text-3xl">{t("program.dayByDay")}</h2>
                <span className="text-sm font-semibold text-primary/80">{durationLabel}</span>
              </div>
              <ProgramDays days={overview.days} />
            </section>
          )}

          {(program.content_steps?.length ?? 0) > 0 && (
            <section id="places" aria-labelledby="places-title" className="scroll-mt-28">
              <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
                <h2 id="places-title" className="!text-2xl font-bold md:!text-3xl">{t("program.placesVisit")}</h2>
                <span className="text-sm font-semibold text-primary/80">
                  {t("program.stops").replace("{n}", String(program.content_steps?.length))}
                </span>
              </div>
              <ProgramStops steps={program.content_steps || []} moreLabel={t("program.moreAbout")} />
            </section>
          )}

          {/* Included / not included */}
          <section id="included" aria-label={t("program.included")} className="grid scroll-mt-28 gap-4 md:grid-cols-2">
            <div className="min-w-0 rounded-2xl border border-primary/25 bg-card/60 p-6">
              <h2 className="mb-4 flex items-center gap-2 !text-xl font-bold">
                <Check className="h-5 w-5 text-primary" aria-hidden="true" />
                {t("program.included")}
              </h2>
              <ul className="space-y-2.5">
                {program.includes?.map((item: { id: number; title: string }) => (
                  <li key={item.id} className="flex items-start gap-2.5 text-primary">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    <span className="text-primary">{item.title}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="min-w-0 rounded-2xl border border-primary/15 bg-card/30 p-6">
              <h2 className="mb-4 flex items-center gap-2 !text-xl font-bold">
                <X className="h-5 w-5 text-primary/70" aria-hidden="true" />
                {t("program.excluded")}
              </h2>
              <ul className="space-y-2.5">
                {program.excludes?.map((item: { id: number; title: string }) => (
                  <li key={item.id} className="flex items-start gap-2.5 text-primary">
                    <X className="mt-0.5 h-4 w-4 shrink-0 text-primary/70" aria-hidden="true" />
                    <span className="text-primary/90">{item.title}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Prices per package / group size / season, and the hotels included.
              Client components, but rendered on the server with the program
              data, so the prices are in the HTML too. */}
          {hasPackagePricing(program) && (
            <section id="prices" className="scroll-mt-28">
              {/* ClusterLink inside adds the /de, /us prefix. */}
              <PackagePriceTable program={clientProgram} bookHref={programBookPath(program)} />
            </section>
          )}

          {program.accommodations && program.accommodations.length > 0 && (
            <section>
              <AccommodationOptions options={program.accommodations} />
            </section>
          )}

          {goodToKnow.length > 0 && (
            <section aria-labelledby="good-to-know" className="rounded-2xl border border-primary/20 bg-card/40 p-6">
              <h2 id="good-to-know" className="mb-4 !text-xl font-bold">{t("program.goodToKnow")}</h2>
              <dl className="grid grid-cols-1 gap-x-8 gap-y-4 md:grid-cols-2">
                {goodToKnow.map(({ icon: Icon, label, value }) => (
                  <div key={label} className="flex gap-3">
                    <Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-primary/70">{label}</dt>
                      <dd className="mt-1 font-semibold text-primary">{value}</dd>
                    </div>
                  </div>
                ))}
              </dl>
            </section>
          )}

          <section id="faq" aria-labelledby="faq-title" className="scroll-mt-28">
            <h2 id="faq-title" className="mb-2 !text-2xl font-bold md:!text-3xl">{t("program.faq")}</h2>
            <p className="mb-6">{t("program.faqSubtitle")}</p>
            <div className="[&_details]:!bg-none [&_details]:bg-card/60 [&_h3]:!text-primary [&_p]:!text-primary">
              <ProgramFAQGenerator program={program} />
            </div>
          </section>

          {hasReviews && (
            <section id="reviews" className="scroll-mt-28">
              <ProgramReviewsSection program={clientProgram} initialTestimonials={testimonials?.data || []} />
            </section>
          )}
        </article>

        {/* Sticky buy box beside the content on laptops and up */}
        <aside className="hidden min-[1024px]:sticky min-[1024px]:top-24 min-[1024px]:block min-[1024px]:self-start">
          <ProgramBookingCard program={clientProgram} labels={bookingLabels} />
        </aside>
      </div>

      <PlaceTrips
        name={program.Location || "Egypt"}
        query={(program.Location || "").split(/\s*(?:&|,)\s*/)[0] || "Egypt"}
        excludeId={program.documentId}
        title={t("program.moreTrips").replace("{name}", program.Location || "Egypt")}
        subtitle={t("program.moreTripsSub")}
      />
      <ProgramMobileAction program={clientProgram} />
    </>
  );
}

export async function generateMetadata(props: Parameters<typeof baseMetadata>[0]): Promise<Metadata> {
  await setPageCluster((props as { params?: Promise<{ cluster?: string }> }).params);
  return clusterSeo(await baseMetadata(props));
}
