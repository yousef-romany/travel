import {
  GROUP_BRACKETS,
  hasPackagePricing,
  startingPrice,
  toDateKey,
  type PackagePricingSource,
  type PackageRate,
} from "@/lib/package-pricing";
import type { TourOffer } from "@/components/seo/TourPackageSchema";

const toNumber = (value: unknown): number | null => {
  const n = typeof value === "number" ? value : Number(String(value ?? "").trim());
  return Number.isFinite(n) && n > 0 ? n : null;
};

/**
 * Price range of a program for its structured data, consistent with the page:
 * - lowPrice is the "from $X" the booking card shows (startingPrice), so the
 *   schema never advertises a price the visitor cannot see;
 * - highPrice / offerCount come from the all-year rows plus seasons that have
 *   not ended yet (expired seasons are not offers any more);
 * - legacy programs use their single `price`; no price at all → null (no offer).
 */
export function programOffer(
  program: PackagePricingSource & { price?: number | string | null },
  today: Date = new Date()
): TourOffer | null {
  if (!hasPackagePricing(program)) {
    const price = toNumber(program.price);
    return price ? { lowPrice: price, highPrice: price, offerCount: 1 } : null;
  }

  const todayKey = toDateKey(today) ?? "";
  const rows: PackageRate[] = [
    ...(program.package_rates || []),
    ...(program.seasonal_prices || [])
      .filter((season) => (toDateKey(season?.endDate) ?? "") >= todayKey)
      .flatMap((season) => season?.rates || []),
  ];
  const prices = rows
    .flatMap((row) => GROUP_BRACKETS.map((b) => toNumber(row?.[b.key])))
    .filter((p): p is number => p !== null);

  const low = startingPrice(program) ?? (prices.length ? Math.min(...prices) : null);
  if (!low) return null;
  const high = Math.max(low, ...prices);
  return { lowPrice: low, highPrice: high, offerCount: Math.max(1, prices.length) };
}
