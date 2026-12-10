// Pure helpers for Building Architects, shared by the public pages, admin and MCP tools.

export type Architect = { id: string; name: string; slug: string; personality_id: string | null };

/** Columns to select for an Architect. A Trail also embeds `personality:heritage_items!personality_id(slug)`. */
export const ARCHITECT_COLUMNS = "id, name, slug, personality_id";

const fold = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").trim().toLocaleLowerCase("ro");

export function slugifyArchitect(name: string): string {
  return fold(name)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function sortArchitects<A extends { name: string }>(list: A[], lang: string): A[] {
  return [...list].sort((a, b) => a.name.localeCompare(b.name, lang));
}

/** The first four-digit year in a free-text `year_built`, or null ("sec. XIX"). */
export function yearOf(value: string | null | undefined): number | null {
  const m = value?.match(/\b(1[5-9]\d\d|20\d\d)\b/);
  return m ? Number(m[1]) : null;
}

/** Year ascending, unknown years last, then by title. Display order only. */
export function orderForTrail<B extends { title: string; year_built: string | null }>(
  buildings: B[],
  lang: string,
): B[] {
  return [...buildings].sort(
    (a, b) =>
      (yearOf(a.year_built) ?? Infinity) - (yearOf(b.year_built) ?? Infinity) ||
      a.title.localeCompare(b.title, lang),
  );
}

/** Architects with a Trail: two or more Buildings. */
export function architectsWithTrail<A extends Architect>(
  buildings: { architects: A[] }[],
  lang = "ro",
): A[] {
  const counts = new Map<string, { architect: A; n: number }>();
  for (const b of buildings)
    for (const a of b.architects) {
      const entry = counts.get(a.id) ?? { architect: a, n: 0 };
      entry.n += 1;
      counts.set(a.id, entry);
    }
  return sortArchitects(
    [...counts.values()].filter((e) => e.n >= 2).map((e) => e.architect),
    lang,
  );
}

export function filterByArchitect<B extends { architects: Architect[] }>(
  buildings: B[],
  architectId: string | undefined,
): B[] {
  if (!architectId) return buildings;
  return buildings.filter((b) => b.architects.some((a) => a.id === architectId));
}

/** Matches Architect names, ignoring case and diacritics, to existing Architects. */
export function resolveArchitectNames(
  names: string[],
  architects: Architect[],
): { ids: string[]; unknown: string[] } {
  const idByName = new Map(architects.map((a) => [fold(a.name), a.id]));
  const ids = new Set<string>();
  const unknown: string[] = [];
  for (const name of names) {
    const id = idByName.get(fold(name));
    if (id) ids.add(id);
    else unknown.push(name);
  }
  return { ids: [...ids], unknown };
}

/** Flattens the `building_architects(architects(...))` embed returned by Supabase. */
export function embeddedArchitects<A extends Architect>(
  rows: { architects: A | null }[] | null | undefined,
): A[] {
  return (rows ?? []).flatMap((row) => (row.architects ? [row.architects] : []));
}
