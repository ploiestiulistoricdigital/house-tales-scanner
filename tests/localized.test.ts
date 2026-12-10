import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { localized, pick } from "../src/lib/localized";

describe("pick", () => {
  test("takes the visitor's language when it has text", () => {
    expect(pick("ro", "casa", "house", "maison")).toBe("casa");
    expect(pick("en", "casa", "house", "maison")).toBe("house");
    expect(pick("fr", "casa", "house", "maison")).toBe("maison");
  });

  test("falls back to Romanian first, then to the other language", () => {
    expect(pick("en", "casa", null, "maison")).toBe("casa");
    expect(pick("fr", "casa", "house", null)).toBe("casa");
    expect(pick("en", null, null, "maison")).toBe("maison");
    expect(pick("fr", null, "house", null)).toBe("house");
    expect(pick("ro", null, "house", "maison")).toBe("house");
    expect(pick("ro", null, null, "maison")).toBe("maison");
  });

  test("blank and whitespace-only values count as missing", () => {
    expect(pick("en", "casa", "", "maison")).toBe("casa");
    expect(pick("en", "casa", "   \n", "maison")).toBe("casa");
    expect(pick("ro", "  ", "house", null)).toBe("house");
  });

  test("returns trimmed text", () => {
    expect(pick("en", "casa", "  house \n", null)).toBe("house");
  });

  test("is null when every value is missing", () => {
    expect(pick("ro", null, undefined, "")).toBeNull();
    expect(pick("fr", " ", " ", " ")).toBeNull();
  });
});

describe("localized", () => {
  const row = { name: "Casa", name_en: "House", name_fr: null, note: "x", note_en: "", note_fr: "" };

  test("reads the three columns of the field by name", () => {
    expect(localized(row, "name", "ro")).toBe("Casa");
    expect(localized(row, "name", "en")).toBe("House");
    expect(localized(row, "name", "fr")).toBe("Casa");
  });

  test("a field whose translations are blank falls back to Romanian", () => {
    expect(localized(row, "note", "en")).toBe("x");
  });
});

// One home for the fallback rule: no file may carry its own copy of `pick`,
// and none may pull it from a component.
describe("pick has one home", () => {
  const SRC = join(import.meta.dir, "..", "src");
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (/\.tsx?$/.test(entry.name)) files.push(path);
    }
  };
  walk(SRC);
  const relativeFiles = files.map((f) => relative(SRC, f).replace(/\\/g, "/"));

  test("there are source files to check", () => {
    expect(files.length).toBeGreaterThan(50);
  });

  test("only localized.ts defines pick", () => {
    const definers = files
      .filter((f) => /\bfunction pick\s*\(|\bconst pick\s*=/.test(readFileSync(f, "utf8")))
      .map((f) => relative(SRC, f).replace(/\\/g, "/"));
    expect(definers).toEqual(["lib/localized.ts"]);
    expect(relativeFiles).toContain("lib/localized.ts");
  });

  test("nothing imports pick from a component", () => {
    const offenders = files
      .filter((f) => /import\s*\{[^}]*\bpick\b[^}]*\}\s*from\s*"@\/components\//.test(readFileSync(f, "utf8")))
      .map((f) => relative(SRC, f).replace(/\\/g, "/"));
    expect(offenders).toEqual([]);
  });
});
