/**
 * Package / seasonal pricing.
 *
 * KEEP IN SYNC with `travel-backend/src/utils/package-pricing.ts` (identical copy) — the server recomputes the
 * total at `validate-price` / `verify-payment` time and rejects payments that
 * drift more than 5% from it.
 *
 * Admin model (per program):
 *   package_rates    -> all-year prices: one row per package (affordable /
 *                       silver / gold / platinum) x accommodation (with / without
 *                       hotel), each with a per-person price for Solo, 2-4,
 *                       5-8 and 9-16 travelers.
 *   seasonal_prices  -> date ranges (e.g. "Christmas" 2026-12-20 .. 2027-01-06)
 *                       with their own rows of the same shape.
 *
 * Resolution for (travel date, package, accommodation, travelers):
 *   1. The season covering the date wins; if several overlap, the shortest one
 *      (most specific, e.g. Christmas inside Winter).
 *   2. If that season has no row for the package/accommodation, the all-year
 *      row is used.
 *   3. The group bracket's price is used; an empty bracket falls back to the
 *      nearest filled smaller bracket, then the nearest larger one.
 *   4. Groups above 16 use the 9-16 per-person price.
 *
 * A program with no package_rates and no seasonal_prices keeps the legacy
 * base price + group tier pricing (see group-pricing.ts).
 */

export const PACKAGE_TYPES = ['affordable', 'silver', 'gold', 'platinum'] as const;
export type PackageType = (typeof PACKAGE_TYPES)[number];

export const ACCOMMODATION_TYPES = ['with-hotel', 'without-hotel'] as const;
export type AccommodationType = (typeof ACCOMMODATION_TYPES)[number];

export const GROUP_BRACKETS = [
  { key: 'priceSolo', label: 'Solo', min: 1, max: 1 },
  { key: 'price2to4', label: '2-4 travelers', min: 2, max: 4 },
  { key: 'price5to8', label: '5-8 travelers', min: 5, max: 8 },
  { key: 'price9to16', label: '9-16 travelers', min: 9, max: 16 },
] as const;
export type BracketKey = (typeof GROUP_BRACKETS)[number]['key'];

export interface PackageRate {
  packageType: PackageType;
  accommodation: AccommodationType;
  priceSolo?: number | string | null;
  price2to4?: number | string | null;
  price5to8?: number | string | null;
  price9to16?: number | string | null;
}

export interface PricingSeason {
  name?: string | null;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  rates?: PackageRate[] | null;
}

export interface PackagePricingSource {
  package_rates?: PackageRate[] | null;
  seasonal_prices?: PricingSeason[] | null;
}

export interface PackagePriceResult {
  pricePerPerson: number;
  total: number;
  numberOfTravelers: number;
  packageType: PackageType;
  accommodation: AccommodationType;
  bracket: BracketKey;
  /** Season name when a seasonal price applied, null for all-year prices. */
  season: string | null;
}

const round2 = (value: number): number => Math.round((value + Number.EPSILON) * 100) / 100;

const toPrice = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
};

const isDateString = (value: unknown): value is string =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value);

/** Normalise a Date or date string to YYYY-MM-DD (local calendar day for Date objects). */
export const toDateKey = (value: Date | string | null | undefined): string | null => {
  if (!value) return null;
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, '0');
    const d = String(value.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return isDateString(value) ? value.slice(0, 10) : null;
};

export const hasPackagePricing = (program: PackagePricingSource | null | undefined): boolean =>
  Boolean(
    program &&
      ((Array.isArray(program.package_rates) && program.package_rates.length > 0) ||
        (Array.isArray(program.seasonal_prices) &&
          program.seasonal_prices.some((s) => Array.isArray(s?.rates) && s.rates.length > 0)))
  );

export const bracketFor = (travelers: number): BracketKey => {
  const found = GROUP_BRACKETS.find((b) => travelers >= b.min && travelers <= b.max);
  return found ? found.key : 'price9to16';
};

/** Price of a bracket in a row, falling back to the nearest filled bracket. */
export const ratePrice = (rate: PackageRate | null | undefined, bracket: BracketKey): number | null => {
  if (!rate) return null;
  const idx = GROUP_BRACKETS.findIndex((b) => b.key === bracket);
  const exact = toPrice(rate[bracket]);
  if (exact !== null) return exact;
  for (let i = idx - 1; i >= 0; i--) {
    const p = toPrice(rate[GROUP_BRACKETS[i].key]);
    if (p !== null) return p;
  }
  for (let i = idx + 1; i < GROUP_BRACKETS.length; i++) {
    const p = toPrice(rate[GROUP_BRACKETS[i].key]);
    if (p !== null) return p;
  }
  return null;
};

/** The season covering `dateKey`; the shortest wins when seasons overlap. */
export const findSeason = (
  seasons: PricingSeason[] | null | undefined,
  dateKey: string | null
): PricingSeason | null => {
  if (!dateKey || !Array.isArray(seasons)) return null;
  const span = (s: PricingSeason) => Date.parse(s.endDate) - Date.parse(s.startDate);
  const matches = seasons.filter((s) => {
    if (!isDateString(s?.startDate) || !isDateString(s?.endDate)) return false;
    const start = s.startDate.slice(0, 10);
    const end = s.endDate.slice(0, 10);
    return start <= dateKey && dateKey <= end;
  });
  if (matches.length === 0) return null;
  return matches.sort((a, b) => span(a) - span(b))[0];
};

const findRate = (
  rates: PackageRate[] | null | undefined,
  packageType: PackageType,
  accommodation: AccommodationType
): PackageRate | null =>
  (Array.isArray(rates) ? rates : []).find(
    (r) => r?.packageType === packageType && r?.accommodation === accommodation
  ) || null;

/** The row that applies to a date, plus the season it came from. */
export const resolveRate = (
  program: PackagePricingSource,
  dateKey: string | null,
  packageType: PackageType,
  accommodation: AccommodationType
): { rate: PackageRate | null; season: string | null } => {
  const season = findSeason(program.seasonal_prices, dateKey);
  const seasonal = season ? findRate(season.rates, packageType, accommodation) : null;
  if (seasonal) return { rate: seasonal, season: season?.name?.trim() || 'Seasonal price' };
  return { rate: findRate(program.package_rates, packageType, accommodation), season: null };
};

/**
 * Resolve the price for one booking choice.
 * Returns null when the program does not offer that package/accommodation.
 */
export const resolvePackagePrice = (
  program: PackagePricingSource,
  options: {
    date: Date | string | null | undefined;
    packageType: PackageType;
    accommodation: AccommodationType;
    numberOfTravelers: number;
  }
): PackagePriceResult | null => {
  const travelers = Math.max(Math.floor(Number(options.numberOfTravelers) || 1), 1);
  const bracket = bracketFor(travelers);
  const { rate, season } = resolveRate(program, toDateKey(options.date), options.packageType, options.accommodation);
  const pricePerPerson = ratePrice(rate, bracket);
  if (pricePerPerson === null) return null;
  return {
    pricePerPerson: round2(pricePerPerson),
    total: round2(pricePerPerson * travelers),
    numberOfTravelers: travelers,
    packageType: options.packageType,
    accommodation: options.accommodation,
    bracket,
    season,
  };
};

/** Packages / accommodation combos the program offers (all-year or in any season). */
export const availableOptions = (
  program: PackagePricingSource
): { packages: PackageType[]; accommodations: AccommodationType[] } => {
  const rows: PackageRate[] = [
    ...(program.package_rates || []),
    ...(program.seasonal_prices || []).flatMap((s) => s?.rates || []),
  ].filter((r) => r && GROUP_BRACKETS.some((b) => toPrice(r[b.key]) !== null));
  return {
    packages: PACKAGE_TYPES.filter((p) => rows.some((r) => r.packageType === p)),
    accommodations: ACCOMMODATION_TYPES.filter((a) => rows.some((r) => r.accommodation === a)),
  };
};

/** Lowest per-person price ("from $X"), preferring all-year rows. */
export const startingPrice = (program: PackagePricingSource): number | null => {
  const collect = (rows: PackageRate[]) =>
    rows.flatMap((r) => GROUP_BRACKETS.map((b) => toPrice(r?.[b.key]))).filter((p): p is number => p !== null);
  let prices = collect(program.package_rates || []);
  if (prices.length === 0) prices = collect((program.seasonal_prices || []).flatMap((s) => s?.rates || []));
  return prices.length ? Math.min(...prices) : null;
};

export const isPackageType = (v: unknown): v is PackageType =>
  typeof v === 'string' && (PACKAGE_TYPES as readonly string[]).includes(v);

export const isAccommodationType = (v: unknown): v is AccommodationType =>
  typeof v === 'string' && (ACCOMMODATION_TYPES as readonly string[]).includes(v);
