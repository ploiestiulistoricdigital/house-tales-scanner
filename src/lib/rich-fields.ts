// Which fields of each entity hold rich text. The server sanitizes exactly
// these on save, and the forms use the same list to pick the rich editor and
// to sanitize translations, so the two cannot drift apart. Each name also
// covers its `_en` and `_fr` variants (see `sanitizeRichFields`).
export const RICH_FIELDS = {
  building: ["history"],
  heritage_item: ["description"],
  about_content: ["description"],
  team_member: ["name", "role"],
  istoria: ["description"],
} as const;

/** Whether `field` is one of the rich `fields` of an entity (a base name, not a language variant). */
export function isRichField(fields: readonly string[], field: string): boolean {
  return fields.includes(field);
}
