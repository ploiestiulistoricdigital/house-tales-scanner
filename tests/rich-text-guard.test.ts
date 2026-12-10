// HTML is injected on public pages only through <RichText>, which only ever
// injects sanitized markup. A page that injected on its own could forget to
// sanitize, so nothing else under src/ may use dangerouslySetInnerHTML, and
// routes may not sanitize by hand.
import { expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

const SRC = join(import.meta.dir, "..", "src");
// chart.tsx writes static CSS for the chart theme, not user content.
const MAY_INJECT = ["components/RichText.tsx", "components/ui/chart.tsx"];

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

test("there are source files to check", () => {
  expect(files.length).toBeGreaterThan(50);
});

test("only RichText (and the chart theme) use dangerouslySetInnerHTML", () => {
  const users = files.filter((f) => readFileSync(f, "utf8").includes("dangerouslySetInnerHTML")).map(rel);
  expect(users.sort()).toEqual([...MAY_INJECT].sort());
});

test("no route sanitizes or sniffs html by hand", () => {
  const offenders = files
    .filter((f) => rel(f).startsWith("routes/"))
    .filter((f) => /\b(sanitizeRichText|looksLikeHtml)\b/.test(readFileSync(f, "utf8")))
    .map(rel);
  expect(offenders).toEqual([]);
});
