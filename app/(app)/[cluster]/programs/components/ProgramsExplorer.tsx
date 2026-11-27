"use client";

import { useMemo, useState } from "react";
import { Search, X, SlidersHorizontal } from "lucide-react";
import ProgramCard, { type ProgramCardData } from "@/components/programs/ProgramCard";
import { CompareButton } from "@/components/programs/CompareButton";
import { getImageUrl } from "@/lib/utils";

export interface ExplorerProgram extends ProgramCardData {
  descraption?: string;
}

type Length = "all" | "day" | "short" | "long";
type Sort = "recommended" | "price-asc" | "price-desc" | "duration";

/** "Luxor & Aswan", "Cairo, Giza" → ["Luxor", "Aswan"], ["Cairo", "Giza"] */
const placesOf = (location?: string) =>
  (location || "")
    .split(/\s*(?:&|,|\/|\band\b)\s*/i)
    .map((s) => s.trim())
    // "Egypt" is the whole country, not a destination to filter by.
    .filter((s) => s && s.toLowerCase() !== "egypt");

const lengthOf = (days: number): Length => (days <= 1 ? "day" : days <= 4 ? "short" : "long");

/**
 * Trip list with light filters. Everything is computed from the programs the
 * server already rendered, so the full list (and every link) is in the
 * initial HTML for search engines; filters only hide cards in the browser.
 */
export default function ProgramsExplorer({
  programs,
  labels,
}: {
  programs: ExplorerProgram[];
  labels: Record<
    | "search" | "allDestinations" | "anyLength" | "dayTrip" | "short" | "long" | "sort"
    | "sortRecommended" | "sortPriceLow" | "sortPriceHigh" | "sortDuration" | "results"
    | "noneTitle" | "noneText" | "reset" | "compare",
    string
  >;
}) {
  const [query, setQuery] = useState("");
  const [place, setPlace] = useState("all");
  const [length, setLength] = useState<Length>("all");
  const [sort, setSort] = useState<Sort>("recommended");

  // Destinations, most common first.
  const places = useMemo(() => {
    const counts = new Map<string, number>();
    programs.forEach((p) => placesOf(p.Location).forEach((x) => counts.set(x, (counts.get(x) || 0) + 1)));
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([name]) => name);
  }, [programs]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = programs.filter((p) => {
      const days = Number(p.duration) || 1;
      if (place !== "all" && !placesOf(p.Location).includes(place)) return false;
      if (length !== "all" && lengthOf(days) !== length) return false;
      if (q && !`${p.title} ${p.Location || ""} ${p.descraption || ""}`.toLowerCase().includes(q)) return false;
      return true;
    });
    if (sort === "price-asc") list.sort((a, b) => Number(a.price) - Number(b.price));
    if (sort === "price-desc") list.sort((a, b) => Number(b.price) - Number(a.price));
    if (sort === "duration") list.sort((a, b) => (Number(a.duration) || 1) - (Number(b.duration) || 1));
    return list;
  }, [programs, query, place, length, sort]);

  const filtered = query || place !== "all" || length !== "all";
  const reset = () => {
    setQuery("");
    setPlace("all");
    setLength("all");
  };

  const chip = (active: boolean) =>
    `shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
      active
        ? "border-primary bg-primary text-primary-foreground"
        : "border-primary/30 bg-card/60 text-primary hover:border-primary hover:bg-primary/10"
    }`;

  const lengths: { value: Length; label: string }[] = [
    { value: "all", label: labels.anyLength },
    { value: "day", label: labels.dayTrip },
    { value: "short", label: labels.short },
    { value: "long", label: labels.long },
  ];

  return (
    <>
      {/* Filter bar: sticks under the site header while scrolling the list */}
      <div className="sticky top-[70px] z-30 -mx-4 mb-8 border-y border-primary/15 bg-background/90 px-4 py-4 backdrop-blur-md sm:mx-0 sm:rounded-3xl sm:border md:px-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <label className="relative flex-1">
            <span className="sr-only">{labels.search}</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-primary" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={labels.search}
              className="h-11 w-full rounded-full border border-primary/30 bg-card/60 pl-11 pr-4 text-sm text-primary placeholder:text-primary/50 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </label>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-sm font-semibold text-primary">
              <SlidersHorizontal className="h-4 w-4" aria-hidden />
              <span className="sr-only md:not-sr-only">{labels.sort}</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as Sort)}
                className="h-11 rounded-full border border-primary/30 bg-card/60 px-4 text-sm font-semibold text-primary focus:border-primary focus:outline-none"
              >
                <option value="recommended">{labels.sortRecommended}</option>
                <option value="price-asc">{labels.sortPriceLow}</option>
                <option value="price-desc">{labels.sortPriceHigh}</option>
                <option value="duration">{labels.sortDuration}</option>
              </select>
            </label>
            <span className="ml-auto whitespace-nowrap text-sm font-semibold text-primary" aria-live="polite">
              {labels.results.replace("{n}", String(visible.length))}
            </span>
          </div>
        </div>

        <div className="mt-3 flex gap-2 overflow-x-auto pb-1 scrollbar-hide" role="group" aria-label={labels.allDestinations}>
          <button type="button" className={chip(place === "all")} onClick={() => setPlace("all")} aria-pressed={place === "all"}>
            {labels.allDestinations}
          </button>
          {places.map((p) => (
            <button key={p} type="button" className={chip(place === p)} onClick={() => setPlace(place === p ? "all" : p)} aria-pressed={place === p}>
              {p}
            </button>
          ))}
        </div>
        <div className="mt-2 flex gap-2 overflow-x-auto pb-1 scrollbar-hide" role="group" aria-label={labels.anyLength}>
          {lengths.map((l) => (
            <button key={l.value} type="button" className={chip(length === l.value)} onClick={() => setLength(l.value)} aria-pressed={length === l.value}>
              {l.label}
            </button>
          ))}
          {filtered && (
            <button type="button" onClick={reset} className="ml-auto inline-flex shrink-0 items-center gap-1 px-2 text-sm font-semibold text-primary underline-offset-4 hover:underline">
              <X className="h-4 w-4" aria-hidden />
              {labels.reset}
            </button>
          )}
        </div>
      </div>

      {visible.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-8 lg:grid-cols-3">
          {visible.map((p, i) => (
            <ProgramCard
              key={p.id}
              program={p}
              priority={i < 2}
              footer={
                <CompareButton
                  size="sm"
                  variant="ghost"
                  className="w-full text-primary hover:bg-primary/10 hover:text-primary"
                  program={{
                    id: p.id,
                    documentId: p.documentId,
                    title: p.title,
                    price: Number(p.price),
                    duration: Number(p.duration) || 1,
                    Location: p.Location || "",
                    rating: Number(p.rating) || 0,
                    descraption: p.descraption || "",
                    imageUrl: p.images?.[0] ? getImageUrl(p.images[0]) : undefined,
                  }}
                />
              }
            />
          ))}
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-primary/30 px-6 py-16 text-center">
          <h2 className="mb-3 text-2xl font-bold">{labels.noneTitle}</h2>
          <p className="mx-auto mb-6 max-w-md">{labels.noneText}</p>
          <button type="button" onClick={reset} className="rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground">
            {labels.reset}
          </button>
        </div>
      )}
    </>
  );
}
