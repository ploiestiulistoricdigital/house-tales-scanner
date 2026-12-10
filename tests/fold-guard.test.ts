// Folding accents is one rule, in lib/fold.ts. A copy elsewhere can drift
// (trim, locale, which marks it strips), so no other file may write its own.
import { expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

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

test("there are source files to check", () => {
  expect(files.length).toBeGreaterThan(50);
});

test('only lib/fold.ts uses normalize("NFD")', () => {
  const users = files
    .filter((f) => /normalize\(\s*["']NFD["']\s*\)/.test(readFileSync(f, "utf8")))
    .map((f) => relative(SRC, f).replace(/\\/g, "/"));
  expect(users).toEqual(["lib/fold.ts"]);
});
