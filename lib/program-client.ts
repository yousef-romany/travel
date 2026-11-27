/**
 * The program as sent to client components on the program page.
 *
 * Every itinerary step carries its place subcategories, and with them every
 * linked place article including its full body (`details`, ~8KB each, often
 * the same article several times). The client components never read those:
 * ProgramItinerary only needs a subcategory's name, slug, image and parent
 * category. Serializing them cost ~280KB of RSC payload per program page.
 *
 * Server-only parts of the page (schema, FAQ) keep using the full program.
 */
const DROP_KEYS = new Set(["place_to_go_blogs", "inspire_blogs", "details", "localizations"]);

function strip(value: unknown, depth: number): unknown {
  if (Array.isArray(value)) return value.map((v) => strip(v, depth + 1));
  if (!value || typeof value !== "object") return value;
  const out: Record<string, unknown> = {};
  for (const [key, v] of Object.entries(value as Record<string, unknown>)) {
    // Top-level program fields are kept as they are; nested ones are pruned.
    if (depth > 0 && DROP_KEYS.has(key)) continue;
    out[key] = strip(v, depth + 1);
  }
  return out;
}

export function programForClient<T>(program: T): T {
  return strip(program, 0) as T;
}
