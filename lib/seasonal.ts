/**
 * Seasonal themes (Christmas, Ramadan, ...): which one is active right now.
 *
 * Shared, identical file in zoeholidays/travel and Youth-ZoeHolidays.
 *
 * Seasons are managed in Strapi ("Seasonal Theme" + the "Seasonal Settings"
 * master switch). A season is active when:
 *   - it is enabled (and the master switch is on),
 *   - today (Cairo time) is between startDate and endDate — or, with
 *     repeatYearly, between the same month/day every year (Nov → Jan works),
 *   - its clusters list is empty or contains the visitor's cluster
 *     ("global" = the unprefixed site).
 * When several are active, the shortest wins (e.g. New Year's Eve inside a
 * long Christmas season).
 */

export const SEASON_THEMES = ["christmas", "coptic-christmas", "ramadan", "easter", "sun-festival"] as const;
export type SeasonTheme = (typeof SEASON_THEMES)[number];

export interface SeasonEntry {
  id: string;
  name: string;
  theme: SeasonTheme;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  repeatYearly: boolean;
  enabled: boolean;
  /** Cluster slugs; empty = every version of the site. */
  clusters: string[];
  greeting?: string | null;
  greetingLinkLabel?: string | null;
  greetingLink?: string | null;
}

/** What the page needs to render a season. */
export interface ActiveSeason {
  id: string;
  theme: SeasonTheme;
  greeting: string | null;
  greetingLinkLabel: string | null;
  greetingLink: string | null;
}

export const isSeasonTheme = (v: unknown): v is SeasonTheme =>
  typeof v === "string" && (SEASON_THEMES as readonly string[]).includes(v);

/** Today's date in Egypt, as YYYY-MM-DD. */
export function cairoToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

const DAY = 86_400_000;
const isDate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v);

function inRange(entry: SeasonEntry, today: string): boolean {
  const start = entry.startDate.slice(0, 10);
  const end = entry.endDate.slice(0, 10);
  if (!entry.repeatYearly) return start <= today && today <= end;
  const s = start.slice(5);
  const e = end.slice(5);
  const t = today.slice(5);
  return s <= e ? s <= t && t <= e : t >= s || t <= e; // wraps over New Year
}

function spanDays(entry: SeasonEntry): number {
  const a = Date.parse(entry.startDate.slice(0, 10));
  const b = Date.parse(entry.endDate.slice(0, 10));
  let days = Math.round((b - a) / DAY);
  if (entry.repeatYearly) days = ((days % 365) + 365) % 365;
  return days;
}

export function pickActiveSeason(
  entries: SeasonEntry[],
  options: { today?: string; cluster?: string } = {}
): ActiveSeason | null {
  const today = options.today ?? cairoToday();
  const cluster = options.cluster ?? "global";
  const active = entries
    .filter((e) => e.enabled && isSeasonTheme(e.theme) && isDate(e.startDate) && isDate(e.endDate))
    .filter((e) => e.clusters.length === 0 || e.clusters.includes(cluster))
    .filter((e) => inRange(e, today))
    .sort((a, b) => spanDays(a) - spanDays(b));
  const e = active[0];
  if (!e) return null;
  return {
    id: e.id,
    theme: e.theme,
    greeting: e.greeting?.trim() || null,
    greetingLinkLabel: e.greetingLinkLabel?.trim() || null,
    greetingLink: e.greetingLink?.trim() || null,
  };
}

/** Parse a Strapi "Seasonal Theme" row into a SeasonEntry. */
export function toSeasonEntry(row: Record<string, unknown>): SeasonEntry {
  return {
    id: String(row.documentId ?? row.id ?? ""),
    name: String(row.name ?? ""),
    theme: row.theme as SeasonTheme,
    startDate: String(row.startDate ?? ""),
    endDate: String(row.endDate ?? ""),
    repeatYearly: row.repeatYearly === true,
    enabled: row.enabled !== false,
    clusters: String(row.clusters ?? "")
      .split(/[\s,]+/)
      .map((c) => c.trim().toLowerCase())
      .filter(Boolean),
    greeting: (row.greeting as string) ?? null,
    greetingLinkLabel: (row.greetingLinkLabel as string) ?? null,
    greetingLink: (row.greetingLink as string) ?? null,
  };
}
