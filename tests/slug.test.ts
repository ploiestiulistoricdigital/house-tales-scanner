import { describe, expect, test } from "bun:test";
import { SLUG_RE, slugify } from "../src/lib/slug";

describe("slugify", () => {
  test("folds diacritics instead of dropping the letter", () => {
    expect(slugify("Grădina Mare")).toBe("gradina-mare");
    expect(slugify("Ioan Oprișescu")).toBe("ioan-oprisescu");
    expect(slugify("  Șmina  ")).toBe("smina");
  });

  test("turns every run of other characters into one dash", () => {
    expect(slugify("Toma T. Socolescu")).toBe("toma-t-socolescu");
    expect(slugify("A&B")).toBe("a-b");
    expect(slugify("Casa   —  Mare!!")).toBe("casa-mare");
  });

  test("trims dashes at the edges", () => {
    expect(slugify("--Casa--")).toBe("casa");
    expect(slugify("!!!")).toBe("");
  });

  test("is capped at 100 characters without ending in a dash", () => {
    const slug = slugify(`${"a".repeat(99)} bbb`);
    expect(slug.length).toBeLessThanOrEqual(100);
    expect(slug.endsWith("-")).toBe(false);
    expect(slugify("a".repeat(150))).toHaveLength(100);
  });

  test("is idempotent and always matches SLUG_RE", () => {
    for (const input of ["Grădina Mare", "A&B", "Casa  Dobrescu-Mărăști", "x".repeat(150)]) {
      const slug = slugify(input);
      expect(slugify(slug)).toBe(slug);
      expect(SLUG_RE.test(slug)).toBe(true);
    }
  });
});
