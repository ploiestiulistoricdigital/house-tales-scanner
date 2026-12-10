// Pure helpers for Building tags, shared by the public pages, admin and MCP tools.

export type Tag = { id: string; name: string; name_en: string | null; name_fr: string | null };

import { matchNames } from "./building-relations";

export { TAG_COLUMNS } from "./building-relations";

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

/** Matches Tag names to existing Tags, ignoring case; see `matchNames`. */
export function resolveTagNames(names: string[], tags: Tag[]) {
  return matchNames(names, tags);
}
