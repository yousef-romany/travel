import Link from "@/components/ClusterLink";
import { Ticket, ArrowRight } from "lucide-react";
import ProgramCard from "@/components/programs/ProgramCard";
import { Button } from "@/components/ui/button";
import { getT } from "@/lib/i18n/t";
import SectionHeading from "@/components/sections/SectionHeading";

interface Program {
  id: number;
  documentId: string;
  title: string;
  descraption?: string;
  overView?: string;
  price: number;
  duration?: number;
  rating?: number;
  Location?: string;
  images?: any[];
  status?: "best-seller" | "new" | "popular" | "limited-offer" | string;
}

interface ProgramsSectionProps {
  programs: Program[];
}

export default async function ProgramsSection({ programs }: ProgramsSectionProps) {
  const t = await getT();
  return (
    <section id="programs" className="py-16 sm:py-24 bg-gradient-to-b from-background to-secondary/20 !w-full px-4 sm:px-6 md:px-8 lg:px-12">
      <div className="max-w-7xl mx-auto">
        <SectionHeading
          eyebrow={t("home.programsEyebrow")}
          title={t("home.programsTitle")}
          subtitle={t("home.programsSubtitle")}
        />

        {/* Phones: a swipeable row (keeps the page short). Tablet+: a grid. */}
        <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 pt-2 scrollbar-hide md:mx-0 md:grid md:grid-cols-2 md:gap-8 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-3 lg:gap-10">
          {programs && programs.length > 0 ? (
            programs.map((program, index) => (
              <ProgramCard key={program.id} program={program} priority={index === 0} className="w-[84%] shrink-0 snap-start md:w-auto" />
            ))
          ) : (
            <div className="col-span-full flex w-full flex-col items-center justify-center py-24 bg-muted/20 border border-dashed rounded-[3rem]">
              <Ticket className="h-12 w-12 text-muted-foreground/30 mb-4" />
              <p className="text-muted-foreground text-lg font-medium">We're updating our beautiful programs for you.</p>
            </div>
          )}
        </div>

        <div className="mt-10 flex justify-center sm:mt-14">
          <Link href="/programs">
            <Button
              variant="outline"
              size="lg"
              className="gap-3 text-base font-semibold px-8 py-6 rounded-full border-2 hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all duration-300 shadow-sm hover:shadow-xl group"
            >
              {t("home.viewAllPrograms")}
              <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
