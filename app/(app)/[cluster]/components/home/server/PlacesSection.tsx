import Link from "@/components/ClusterLink";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getImageUrl } from "@/lib/utils";
import { placeCategoryPath } from "@/lib/links";
import { getT } from "@/lib/i18n/t";
import SectionHeading from "@/components/sections/SectionHeading";
import PlaceCard, { excerpt } from "@/components/places/PlaceCard";

interface PlaceCategory {
  id: number;
  documentId?: string;
  slug?: string;
  categoryName: string;
  description?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  image: any;
  place_to_go_blogs?: unknown[];
}

/**
 * Places to Go on the homepage: every destination as a photo card (all
 * visible at once, unlike the old one-at-a-time carousel), linking to its
 * guide. Server-rendered, so all destination links are in the HTML.
 */
export default async function PlacesSection({ categories }: { categories: PlaceCategory[] }) {
  const list = (categories || []).filter((c) => c?.categoryName);
  if (!list.length) return null;
  const t = await getT();

  return (
    <section id="places-to-go" className="relative !w-full bg-secondary/30 px-4 py-16 sm:px-6 sm:py-24 md:px-8 lg:px-12">
      <div className="mx-auto max-w-7xl">
        <SectionHeading eyebrow={t("home.placesEyebrow")} title={t("home.placesTitle")} subtitle={t("home.placesSubtitle")} />

        {/* Phones: a swipeable row; tablet+: a centred grid */}
        <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 scrollbar-hide md:mx-0 md:flex-wrap md:justify-center md:gap-6 md:overflow-visible md:px-0 md:pb-0 lg:gap-8">
          {list.map((c) => {
            const count = c.place_to_go_blogs?.length || 0;
            return (
              <PlaceCard
                key={c.id}
                variant="tall"
                href={placeCategoryPath(c as never)}
                title={c.categoryName}
                image={getImageUrl(c.image)}
                text={excerpt(c.description, 120)}
                meta={count > 0 ? `${count} ${count === 1 ? t("places.countOne") : t("places.count")}` : undefined}
                cta={t("places.explore")}
                className="w-[78%] shrink-0 snap-start md:w-[calc(50%-12px)] lg:w-[calc(33.333%-22px)]"
              />
            );
          })}
        </div>

        <div className="mt-10 flex justify-center sm:mt-14">
          <Link href="/placesTogo">
            <Button
              variant="outline"
              size="lg"
              className="gap-3 rounded-full border-2 px-8 py-6 text-base font-semibold shadow-sm transition-all duration-300 hover:border-primary hover:bg-primary hover:text-primary-foreground hover:shadow-xl"
            >
              <Compass className="h-5 w-5" aria-hidden="true" />
              {t("home.viewAllPlaces")}
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
