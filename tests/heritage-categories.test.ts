import { describe, expect, test } from "bun:test";
import { Constants } from "../src/integrations/supabase/types";
import {
  GENERAL_CATEGORIES,
  HERITAGE_CATEGORIES,
  ISTORIA_CATEGORIES,
  categoriesFor,
  categoryNavKey,
  categoryRoute,
} from "../src/lib/heritage-categories";

describe("HERITAGE_CATEGORIES", () => {
  test("is the database enum", () => {
    expect([...HERITAGE_CATEGORIES]).toEqual([...Constants.public.Enums.heritage_category]);
  });
});

describe("admin variants", () => {
  test("istoria is exactly locuri_disparute", () => {
    expect([...ISTORIA_CATEGORIES]).toEqual(["locuri_disparute"]);
    expect([...categoriesFor("istoria")]).toEqual(["locuri_disparute"]);
  });

  test("the two variants are disjoint and together cover every category", () => {
    const overlap = ISTORIA_CATEGORIES.filter((c) => GENERAL_CATEGORIES.includes(c));
    expect(overlap).toEqual([]);
    expect([...ISTORIA_CATEGORIES, ...GENERAL_CATEGORIES].sort()).toEqual([...HERITAGE_CATEGORIES].sort());
    expect([...categoriesFor("general")]).toEqual([...GENERAL_CATEGORIES]);
  });
});

describe("routes and nav keys", () => {
  test("every category has both, and nothing else does", () => {
    expect(Object.keys(categoryRoute).sort()).toEqual([...HERITAGE_CATEGORIES].sort());
    expect(Object.keys(categoryNavKey).sort()).toEqual([...HERITAGE_CATEGORIES].sort());
  });

  test("routes are absolute paths", () => {
    for (const route of Object.values(categoryRoute)) expect(route).toMatch(/^\/[a-z-]*$/);
  });

  test("nav keys are nav.* keys", () => {
    for (const key of Object.values(categoryNavKey)) expect(key).toMatch(/^nav\.[A-Za-z]+$/);
  });
});
