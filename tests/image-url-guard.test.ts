// Image URLs are validated by one rule (lib/image-url.ts). A server input that
// writes its own `.url()` would accept `javascript:` and similar, and several
// stored URLs are rendered as links, so none may.
import { expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const LIB = join(import.meta.dir, "..", "src", "lib");
const TOOLS = join(LIB, "mcp", "tools");

const files = [
  ...readdirSync(LIB).filter((name) => name.endsWith(".functions.ts")).map((name) => join(LIB, name)),
  ...readdirSync(TOOLS).filter((name) => name.endsWith(".ts")).map((name) => join(TOOLS, name)),
];

test("there are server inputs to check", () => {
  expect(files.length).toBeGreaterThan(15);
});

test("no server function or MCP tool writes its own .url()", () => {
  const offenders = files
    .filter((f) => /\.url\(|\bz\.url\(/.test(readFileSync(f, "utf8")))
    .map((f) => f.slice(LIB.length + 1).replace(/\\/g, "/"));
  expect(offenders).toEqual([]);
});
