import type { Metadata } from "next";
import ProgramsExplorer, { type ExplorerProgram } from "./components/ProgramsExplorer";
import PlacesHero from "@/components/places/PlacesHero";
import FinalCtaSection from "@/components/sections/FinalCtaSection";
import HowItWorksSection from "../components/home/server/HowItWorksSection";
import { getT } from "@/lib/i18n/t";
import BreadcrumbSchema from "@/components/seo/BreadcrumbSchema";
import CollectionPageSchema from "@/components/seo/CollectionPageSchema";
import { programPath } from "@/lib/links";
import { fetchProgramsList } from "@/fetch/programs";
import { DEFAULT_OG_IMAGE, SITE_URL } from "@/lib/seo-config";
import { setPageCluster } from "@/lib/i18n/request-store";
import { clusterSeo } from "@/lib/i18n/seo";

const OG_IMAGE = DEFAULT_OG_IMAGE;
const HERO_IMAGE = "https://res.cloudinary.com/dir8ao2mt/image/upload/v1764619947/Pyramids_Egypt_wobalm.jpg";
const CTA_IMAGE =
  "https://res.cloudinary.com/dir8ao2mt/image/upload/v1738112213/young-tourist-wearing-blue-turban-standing-near-great-sphinx-giza-cairo-egypt_1_sjvfoh.jpg";

const pageMetadata: Metadata = {
  title: "Egypt Travel Programs & Tour Packages",
  description: "Explore our curated Egypt travel programs and tour packages. From pyramids to Nile cruises, find the perfect Egyptian adventure with expert guides, luxury accommodations, and unforgettable experiences.",
  keywords: [
    "Egypt tour packages", "Egypt travel programs", "pyramids tour", "Nile cruise packages",
    "Cairo tours", "Luxor Aswan tours", "Egypt vacation packages", "Egyptian holiday packages",
    "luxury Egypt tours", "family Egypt tours", "honeymoon Egypt packages", "adventure tours Egypt",
    "best Egypt tours", "affordable Egypt packages"
  ],
  authors: [{ name: "ZoeHoliday" }],
  alternates: {
    canonical: `${SITE_URL}/programs`,
  },
  openGraph: {
    title: "Egypt Travel Programs & Tour Packages | ZoeHoliday",
    description: "Explore our curated Egypt travel programs and tour packages. From pyramids to Nile cruises, find the perfect Egyptian adventure.",
    type: "website",
    url: `${SITE_URL}/programs`,
    siteName: "ZoeHoliday",
    locale: "en_US",
    images: [
      {
        url: OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "Egypt Travel Programs - Pyramids, Nile Cruises & Ancient Temples",
        type: "image/jpeg",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Egypt Travel Programs & Tour Packages | ZoeHoliday",
    description: "Explore our curated Egypt travel programs and tour packages. From pyramids to Nile cruises, find the perfect Egyptian adventure.",
    images: [OG_IMAGE],
    creator: "@zoeholiday",
    site: "@zoeholiday",
  },
};

// Revalidate every 30 minutes
export const revalidate = 1800; // 30 minutes in seconds

export default async function Programs({ params: clusterParams }: { params: Promise<{ cluster: string }> }) {
  await setPageCluster(clusterParams);
  const t = await getT();
  let data;
  try {
    data = await fetchProgramsList(100);
  } catch (error) {
    console.error("Error fetching programs:", error);
    data = { data: [], meta: { pagination: { page: 1, pageSize: 100, pageCount: 0, total: 0 } } };
  }

  // Prepare items for CollectionPageSchema
  const programItems = data.data.map((program) => ({
    name: program.title,
    url: `${SITE_URL}${programPath(program)}`,
    description: program.descraption,
    image: program.images?.[0]?.url || '',
  }));

  return (
    <>
      <BreadcrumbSchema
        items={[
          { name: "Home", item: "/" },
          { name: "Programs", item: "/programs" }
        ]}
      />
      <CollectionPageSchema
        name="Egypt Travel Programs & Tour Packages"
        description="Explore our curated collection of Egypt travel programs and tour packages. From pyramids to Nile cruises, find the perfect Egyptian adventure."
        url={`${SITE_URL}/programs`}
        items={programItems.slice(0, 20)}
      />
      <PlacesHero
        size="md"
        image={HERO_IMAGE}
        imageAlt="Pyramids of Giza"
        eyebrow={t("programs.eyebrow")}
        title={t("programs.title")}
        subtitle={t("programs.subtitle")}
        crumbs={[{ label: "Home", href: "/" }, { label: "Programs" }]}
      />

      <section className="!w-full px-4 py-10 sm:px-6 md:px-8 md:py-14">
        <div className="mx-auto max-w-7xl">
          <ProgramsExplorer
            programs={data.data as unknown as ExplorerProgram[]}
            labels={{
              search: t("programs.search"),
              allDestinations: t("programs.allDestinations"),
              anyLength: t("programs.anyLength"),
              dayTrip: t("programs.dayTrip"),
              short: t("programs.short"),
              long: t("programs.long"),
              sort: t("programs.sort"),
              sortRecommended: t("programs.sortRecommended"),
              sortPriceLow: t("programs.sortPriceLow"),
              sortPriceHigh: t("programs.sortPriceHigh"),
              sortDuration: t("programs.sortDuration"),
              results: t("programs.results"),
              noneTitle: t("programs.noneTitle"),
              noneText: t("programs.noneText"),
              reset: t("programs.reset"),
              compare: t("programs.compare"),
            }}
          />
        </div>
      </section>

      <HowItWorksSection />

      <FinalCtaSection title={t("programs.ctaTitle")} text={t("programs.ctaText")} image={CTA_IMAGE} />
    </>
  );
}

export async function generateMetadata({ params }: { params: Promise<{ cluster: string }> }): Promise<Metadata> {
  await setPageCluster(params);
  return clusterSeo(pageMetadata, "/programs");
}
