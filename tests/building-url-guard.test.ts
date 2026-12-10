// A Building's QR image URL has one home (lib/building-url.ts) and turning a
// blob into base64 or a data URL has one (lib/blob.ts). A copy elsewhere can
// drift (size, margin, which origin the QR encodes), so none may exist.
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
const rel = (f: string) => relative(SRC, f).replace(/\\/g, "/");
const using = (pattern: RegExp) => files.filter((f) => pattern.test(readFileSync(f, "utf8"))).map(rel);

test("there are source files to check", () => {
  expect(files.length).toBeGreaterThan(50);
});

test("only lib/building-url.ts builds a QR image URL", () => {
  expect(using(/api\.qrserver\.com/)).toEqual(["lib/building-url.ts"]);
});

test("nothing under src/ uses FileReader", () => {
  expect(using(/\bnew FileReader\b/)).toEqual([]);
});
