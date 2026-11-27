"use client";

import { useMemo, useState } from "react";
import Link from "@/components/ClusterLink";
import { format, parseISO } from "date-fns";
import { CalendarRange, Hotel, BedDouble } from "lucide-react";
import {
  ACCOMMODATION_TYPES,
  GROUP_BRACKETS,
  PACKAGE_TYPES,
  ratePrice,
  toDateKey,
  type PackagePricingSource,
  type PackageRate,
} from "@/lib/package-pricing";
import { ACCOMMODATION_LABEL, PACKAGE_META } from "@/components/programs/PackagePicker";

interface PackagePriceTableProps {
  program: PackagePricingSource;
  /** Booking page path; package/hotel are appended as query params. */
  bookHref: string;
}

const fmtDate = (d: string) => {
  try {
    return format(parseISO(d), "d MMM yyyy");
  } catch {
    return d;
  }
};

/**
 * Per-person price table: package x accommodation rows, group-size columns,
 * switchable between the all-year prices and each upcoming season.
 */
export default function PackagePriceTable({ program, bookHref }: PackagePriceTableProps) {
  const today = toDateKey(new Date()) as string;
  const seasons = useMemo(
    () =>
      (program.seasonal_prices || [])
        .filter((s) => s?.endDate && s.endDate.slice(0, 10) >= today && (s.rates?.length ?? 0) > 0)
        .sort((a, b) => a.startDate.localeCompare(b.startDate)),
    [program.seasonal_prices, today]
  );
  const hasAllYear = (program.package_rates?.length ?? 0) > 0;
  const [selected, setSelected] = useState<number>(hasAllYear ? -1 : 0);

  const season = selected >= 0 ? seasons[selected] : null;
  const findRow = (rows: PackageRate[] | null | undefined, p: string, a: string) =>
    (rows || []).find((r) => r?.packageType === p && r?.accommodation === a) || null;

  const rows = PACKAGE_TYPES.flatMap((p) =>
    ACCOMMODATION_TYPES.map((a) => {
      // Same rule as checkout: the season's row, else the all-year row.
      const rate = (season && findRow(season.rates, p, a)) || findRow(program.package_rates, p, a);
      return { p, a, rate };
    })
  ).filter((r) => r.rate && GROUP_BRACKETS.some((b) => ratePrice(r.rate, b.key) !== null));

  if (!hasAllYear && seasons.length === 0) return null;

  return (
    <div className="bg-gradient-to-br from-card to-card/50 border border-primary/20 rounded-2xl p-6 md:p-8 shadow-xl">
      <h2 className="text-3xl font-bold mb-2 text-brand-gradient">
        Prices & Packages
      </h2>
      <p className="text-sm text-muted-foreground mb-5">
        Price per person in USD. The more travelers in your group, the lower the price per person.
      </p>

      {(seasons.length > 0) && (
        <div className="flex flex-wrap gap-2 mb-5" role="tablist" aria-label="Travel period">
          {hasAllYear && (
            <button
              type="button"
              role="tab"
              aria-selected={selected === -1}
              onClick={() => setSelected(-1)}
              className={`rounded-full border px-4 py-1.5 text-sm transition ${
                selected === -1 ? "border-primary bg-primary text-primary-foreground" : "hover:border-primary/50"
              }`}
            >
              Regular dates
            </button>
          )}
          {seasons.map((s, i) => (
            <button
              key={`${s.name}-${s.startDate}`}
              type="button"
              role="tab"
              aria-selected={selected === i}
              onClick={() => setSelected(i)}
              className={`flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm transition ${
                selected === i ? "border-primary bg-primary text-primary-foreground" : "hover:border-primary/50"
              }`}
            >
              <CalendarRange className="h-3.5 w-3.5" />
              {s.name || "Season"}: {fmtDate(s.startDate)} – {fmtDate(s.endDate)}
            </button>
          ))}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50">
            <tr>
              <th className="p-3 text-left font-semibold">Package</th>
              {GROUP_BRACKETS.map((b) => (
                <th key={b.key} className="p-3 text-right font-semibold whitespace-nowrap">
                  {b.key === "priceSolo" ? "Solo" : `${b.min}–${b.max}`}
                </th>
              ))}
              <th className="p-3" />
            </tr>
          </thead>
          <tbody>
            {rows.map(({ p, a, rate }) => {
              const meta = PACKAGE_META[p];
              const Icon = meta.icon;
              const HotelIcon = a === "with-hotel" ? Hotel : BedDouble;
              return (
                <tr key={`${p}-${a}`} className="border-t">
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      <span className={`rounded-full p-1.5 ${meta.className}`}>
                        <Icon className="h-4 w-4" />
                      </span>
                      <div>
                        <div className="font-semibold">{meta.label}</div>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <HotelIcon className="h-3 w-3" />
                          {ACCOMMODATION_LABEL[a]}
                        </div>
                      </div>
                    </div>
                  </td>
                  {GROUP_BRACKETS.map((b) => {
                    const price = ratePrice(rate, b.key);
                    return (
                      <td key={b.key} className="p-3 text-right font-semibold whitespace-nowrap">
                        {price !== null ? `$${price.toFixed(0)}` : "—"}
                      </td>
                    );
                  })}
                  <td className="p-3 text-right">
                    <Link
                      href={`${bookHref}?package=${p}&hotel=${a}`}
                      className="text-primary font-medium hover:underline whitespace-nowrap"
                    >
                      Book
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {season && (
        <p className="mt-3 text-xs text-muted-foreground">
          These prices apply to travel dates from {fmtDate(season.startDate)} to {fmtDate(season.endDate)}.
        </p>
      )}
    </div>
  );
}
