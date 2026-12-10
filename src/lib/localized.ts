import type { Lang } from "./i18n";

type Text = string | null | undefined;

const clean = (s: Text) => (s && s.trim() ? s.trim() : null);

/**
 * The text for `lang` out of a Romanian, English and French value. Blank
 * counts as missing; a missing translation falls back to Romanian first,
 * then to the other language. Null only when all three are missing.
 */
export function pick(lang: Lang, ro: Text, en: Text, fr: Text): string | null {
  const r = clean(ro);
  const e = clean(en);
  const f = clean(fr);
  if (lang === "en") return e ?? r ?? f ?? null;
  if (lang === "fr") return f ?? r ?? e ?? null;
  return r ?? e ?? f ?? null;
}

/** A row that has `field`, `field_en` and `field_fr`. */
type Localizable<F extends string> = Record<F | `${F}_en` | `${F}_fr`, Text>;

/** `pick` for a row's `field`, reading its `_en` and `_fr` columns itself. */
export function localized<F extends string>(row: Localizable<F>, field: F, lang: Lang): string | null {
  return pick(lang, row[field], row[`${field}_en`], row[`${field}_fr`]);
}
