// How a Building's Tags and Architects hang off it: the embeds callers put in
// a select, the flatteners that read them back, and the one rule that matches
// names to Tags and Architects. Callers keep running their own typed queries
// (the fragments are literal types, so Supabase still infers the rows). Pure
// and browser-safe: it is shared by the public pages, the admin and the MCP
// tools.
import type { Architect } from "./architects";
import type { Tag } from "./tags";

/** Columns to select for a Tag. */
export const TAG_COLUMNS = "id, name, name_en, name_fr";
/** Columns to select for an Architect. A Trail also embeds `personality:heritage_items!personality_id(slug)`. */
export const ARCHITECT_COLUMNS = "id, name, slug, personality_id";

// Fragments, to splice into a select string followed by `as const`.
export const TAG_EMBED = `building_tags(tags(${TAG_COLUMNS}))` as const;
export const TAG_NAMES_EMBED = "building_tags(tags(name))" as const;
export const TAG_IDS_EMBED = "building_tags(tag_id)" as const;
export const ARCHITECT_EMBED = `building_architects(architects(${ARCHITECT_COLUMNS}))` as const;
export const ARCHITECT_NAMES_EMBED = "building_architects(architects(name))" as const;
export const ARCHITECT_IDS_EMBED = "building_architects(architect_id)" as const;

/** The Architect embed with something more selected beside the columns, e.g. a Trail's `personality` join. */
export function architectEmbed<const Extra extends string>(extra: Extra) {
  return `building_architects(architects(${ARCHITECT_COLUMNS}, ${extra}))` as `building_architects(architects(${typeof ARCHITECT_COLUMNS}, ${Extra}))`;
}

/** Flattens the `building_tags(tags(...))` embed. */
export function flattenTags(rows: { tags: Tag | null }[] | null | undefined): Tag[] {
  return (rows ?? []).flatMap((row) => (row.tags ? [row.tags] : []));
}

/** Flattens the `building_architects(architects(...))` embed. */
export function flattenArchitects<A extends Architect>(
  rows: { architects: A | null }[] | null | undefined,
): A[] {
  return (rows ?? []).flatMap((row) => (row.architects ? [row.architects] : []));
}

const byRomanian = (a: string, b: string) => a.localeCompare(b, "ro");

/** The Tag names of the `building_tags(tags(name))` embed, sorted. */
export function tagNames(rows: { tags: { name: string } | null }[] | null | undefined): string[] {
  return (rows ?? []).flatMap((row) => (row.tags ? [row.tags.name] : [])).sort(byRomanian);
}

/** The Architect names of the `building_architects(architects(name))` embed, sorted. */
export function architectNames(
  rows: { architects: { name: string } | null }[] | null | undefined,
): string[] {
  return (rows ?? [])
    .flatMap((row) => (row.architects ? [row.architects.name] : []))
    .sort(byRomanian);
}

/** The ids of the `building_tags(tag_id)` embed. */
export function tagIds(rows: { tag_id: string }[] | null | undefined): string[] {
  return (rows ?? []).map((row) => row.tag_id);
}

/** The ids of the `building_architects(architect_id)` embed. */
export function architectIds(rows: { architect_id: string }[] | null | undefined): string[] {
  return (rows ?? []).map((row) => row.architect_id);
}

const exact = (s: string) => s.normalize("NFC").trim().toLocaleLowerCase("ro");
const folded = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").trim().toLocaleLowerCase("ro");

/**
 * Matches names to existing Tags or Architects, ignoring case. An exact match
 * wins; otherwise diacritics are folded ("Gradina" finds "Grădină"). A name
 * that folds to more than one entry is ambiguous: it is reported, never guessed.
 */
export function matchNames(
  names: string[],
  items: { id: string; name: string }[],
): { ids: string[]; unknown: string[]; ambiguous: string[] } {
  const ids = new Set<string>();
  const unknown: string[] = [];
  const ambiguous: string[] = [];
  for (const name of names) {
    let found = items.filter((item) => exact(item.name) === exact(name));
    if (found.length === 0) found = items.filter((item) => folded(item.name) === folded(name));
    if (found.length === 1) ids.add(found[0].id);
    else if (found.length === 0) unknown.push(name);
    else ambiguous.push(name);
  }
  return { ids: [...ids], unknown, ambiguous };
}
