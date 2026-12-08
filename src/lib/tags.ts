// Pure helpers for Building tags, shared by the public pages, admin and MCP tools.

export type Tag = { id: string; name: string; name_en: string | null; name_fr: string | null };

/** Columns to select for a Tag. */
export const TAG_COLUMNS = "id, name, name_en, name_fr";

export function tagName(tag: Tag, lang: string): string {
  const translated = lang === "en" ? tag.name_en : lang === "fr" ? tag.name_fr : null;
  return translated?.trim() || tag.name;
}

export function sortTags(tags: Tag[], lang: string): Tag[] {
  return [...tags].sort((a, b) => tagName(a, lang).localeCompare(tagName(b, lang), lang));
}

export function tagsInUse(buildings: { tags: Tag[] }[], lang: string): Tag[] {
  const byId = new Map(buildings.flatMap((b) => b.tags).map((t) => [t.id, t]));
  return sortTags([...byId.values()], lang);
}

export function filterByTag<B extends { tags: Tag[] }>(
  buildings: B[],
  tagId: string | undefined,
): B[] {
  if (!tagId) return buildings;
  return buildings.filter((b) => b.tags.some((t) => t.id === tagId));
}

/** Matches Romanian tag names, ignoring case, to existing tags. */
export function resolveTagNames(
  names: string[],
  tags: Tag[],
): { ids: string[]; unknown: string[] } {
  const key = (s: string) => s.normalize("NFC").trim().toLocaleLowerCase("ro");
  const idByName = new Map(tags.map((t) => [key(t.name), t.id]));
  const ids = new Set<string>();
  const unknown: string[] = [];
  for (const name of names) {
    const id = idByName.get(key(name));
    if (id) ids.add(id);
    else unknown.push(name);
  }
  return { ids: [...ids], unknown };
}

/** Flattens the `building_tags(tags(...))` embed returned by Supabase. */
export function embeddedTags(rows: { tags: Tag | null }[] | null | undefined): Tag[] {
  return (rows ?? []).flatMap((row) => (row.tags ? [row.tags] : []));
}
