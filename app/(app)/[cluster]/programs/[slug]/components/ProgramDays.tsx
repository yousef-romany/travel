import { ChevronDown } from "lucide-react";
import MarkdownRenderer from "@/components/MarkdownRenderer";

export interface TripDay {
  label: string; // "Day 1"
  title: string; // "Arrival in Aswan"
  body: string; // markdown
}

const clean = (line: string) => line.replace(/^[#>\s*_]+|[*_\s]+$/g, "").trim();

/**
 * Splits a CMS overview ("…intro…\n**Day 1: Arrival in Aswan**\ntext\n**Day 2: …**")
 * into the intro and one entry per day. Overviews without "Day N" lines give
 * no days, and the page shows the overview as one text instead.
 */
export function splitOverview(text?: string | null, title?: string): { intro: string; days: TripDay[] } {
  const lines = (text || "").replace(/\r\n/g, "\n").split("\n");
  const intro: string[] = [];
  const days: TripDay[] = [];
  const titleKey = (title || "").replace(/[^a-z0-9]/gi, "").toLowerCase();

  for (const raw of lines) {
    const line = clean(raw);
    const day = line.match(/^(Day\s*\d+(?:\s*[-–&]\s*\d+)?)\s*[:\-–—.]?\s*(.*)$/i);
    // A day heading: a short "Day N: title" line (not a sentence that starts with "Day").
    if (day && line.length <= 90) {
      days.push({ label: day[1].replace(/\s+/g, " "), title: day[2].replace(/[*_]+/g, "").trim(), body: "" });
      continue;
    }
    if (days.length) days[days.length - 1].body += `${raw}\n\n`;
    else if (!(intro.length === 0 && titleKey && line.replace(/[^a-z0-9]/gi, "").toLowerCase() === titleKey)) {
      intro.push(raw);
    }
  }
  return {
    intro: intro.join("\n\n").replace(/\n{3,}/g, "\n\n").trim(),
    days: days.map((d) => ({ ...d, body: d.body.replace(/\n{3,}/g, "\n\n").trim() })),
  };
}

const BODY = "text-base leading-relaxed [&_li]:!text-primary [&_p]:mb-3 [&_p]:!leading-[1.75] [&_p]:!text-primary [&_strong]:!font-bold [&_strong]:!text-primary";

/** Day-by-day plan: numbered cards, the first one open; all text is in the HTML. */
export function ProgramDays({ days }: { days: TripDay[] }) {
  return (
    <ol className="space-y-3">
      {days.map((day, i) => (
        <li key={i}>
          <details className="group rounded-2xl border border-primary/20 bg-card/60 transition-colors open:border-primary/45 open:bg-card" open={i === 0}>
            <summary className="flex cursor-pointer list-none items-center gap-4 p-4 sm:p-5 [&::-webkit-details-marker]:hidden">
              <span className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <span className="text-[0.6rem] font-bold uppercase leading-none tracking-wider">{day.label.replace(/\d.*$/, "").trim() || "Day"}</span>
                <span className="text-lg font-bold leading-none">{day.label.replace(/^\D+/, "")}</span>
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="!text-lg font-bold leading-snug md:!text-xl">{day.title || day.label}</h3>
              </div>
              <ChevronDown className="h-5 w-5 shrink-0 text-primary transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            {day.body && (
              <div className="border-t border-primary/15 px-4 pb-5 pt-4 sm:px-5 sm:pl-[5.25rem]">
                <MarkdownRenderer className={BODY}>{day.body}</MarkdownRenderer>
              </div>
            )}
          </details>
        </li>
      ))}
    </ol>
  );
}
