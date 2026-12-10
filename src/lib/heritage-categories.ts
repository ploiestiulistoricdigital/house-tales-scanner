import { Constants } from "@/integrations/supabase/types";

/** Every Heritage category, as the database enum defines it (regenerate the types when it changes). */
export const HERITAGE_CATEGORIES = Constants.public.Enums.heritage_category;
export type HeritageCategory = (typeof HERITAGE_CATEGORIES)[number];

/** The public page a category's items are listed on. A category without an entry fails to compile. */
export const categoryRoute = {
  locuri_disparute: "/istoria-ploiestiului",
  oameni_povesti: "/personalitati",
  documente_arhiva: "/arhiva",
  poveste_din_oras: "/",
} as const satisfies Record<HeritageCategory, string>;

/** The nav label of that page, for "back to ..." links. */
export const categoryNavKey = {
  locuri_disparute: "nav.locuriDisparute",
  oameni_povesti: "nav.personalitati",
  documente_arhiva: "nav.arhiva",
  poveste_din_oras: "nav.acasa",
} as const satisfies Record<HeritageCategory, string>;

// "istoria" = the dedicated Ploieștiul istoric admin section (locuri_disparute);
// "general" = the Heritage admin section, covering every other category.
export type HeritageAdminVariant = "istoria" | "general";
export const ISTORIA_CATEGORIES: readonly HeritageCategory[] = ["locuri_disparute"];
export const GENERAL_CATEGORIES: readonly HeritageCategory[] = HERITAGE_CATEGORIES.filter(
  (c) => !ISTORIA_CATEGORIES.includes(c),
);
export function categoriesFor(variant: HeritageAdminVariant): readonly HeritageCategory[] {
  return variant === "istoria" ? ISTORIA_CATEGORIES : GENERAL_CATEGORIES;
}
