import { searchPrograms } from "@/fetch/programs";
import ProgramCard, { type ProgramCardData } from "@/components/programs/ProgramCard";
import SectionHeading from "@/components/sections/SectionHeading";
import { getT } from "@/lib/i18n/t";

/**
 * Trips that visit a destination, rendered on the server (the old client
 * carousel searched by URL slug and rarely found anything). Hidden when
 * no trip matches.
 */
export default async function PlaceTrips({
  name,
  query,
  excludeId,
  title,
  subtitle,
}: {
  name: string;
  query?: string;
  /** documentId of the trip being viewed, left out of the list. */
  excludeId?: string;
  title?: string;
  subtitle?: string;
}) {
  let programs: ProgramCardData[] = [];
  try {
    const res = await searchPrograms(query || name, 7);
    programs = ((res?.data || []) as unknown as ProgramCardData[]).filter((p) => p.documentId !== excludeId).slice(0, 6);
  } catch {
    return null;
  }
  if (!programs.length) return null;
  const t = await getT();
  const fill = (s: string) => s.replace("{name}", name);

  return (
    <section className="!w-full px-4 py-16 sm:px-6 sm:py-20 md:px-8">
      <div className="mx-auto max-w-7xl">
        <SectionHeading
          eyebrow={t("places.tripsEyebrow")}
          title={title || fill(t("places.tripsTitle"))}
          subtitle={subtitle || fill(t("places.tripsSubtitle"))}
        />
        <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 pt-2 scrollbar-hide md:mx-0 md:grid md:grid-cols-2 md:gap-8 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-3">
          {programs.map((p) => (
            <ProgramCard key={p.id} program={p} className="w-[84%] shrink-0 snap-start md:w-auto" />
          ))}
        </div>
      </div>
    </section>
  );
}
