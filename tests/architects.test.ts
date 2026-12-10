// Run with: bun test tests/architects.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  architectsWithTrail,
  embeddedArchitects,
  filterByArchitect,
  orderForTrail,
  resolveArchitectNames,
  slugifyArchitect,
  yearOf,
  type Architect,
} from "../src/lib/architects.ts";

const arch = (id: string, name: string): Architect => ({
  id,
  name,
  slug: slugifyArchitect(name),
  personality_id: null,
});

test("slugifyArchitect drops diacritics, dots and case", () => {
  assert.equal(slugifyArchitect("Toma T. Socolescu"), "toma-t-socolescu");
  assert.equal(slugifyArchitect("Ioan Oprișescu"), "ioan-oprisescu");
  assert.equal(slugifyArchitect("  Șmina  "), "smina");
});

test("yearOf reads the first four-digit year, else null", () => {
  assert.equal(yearOf("1895"), 1895);
  assert.equal(yearOf("1900–1905"), 1900);
  assert.equal(yearOf("sec. XIX"), null);
  assert.equal(yearOf(null), null);
});

test("orderForTrail sorts by year, unknown last, then title", () => {
  const b = (title: string, year_built: string | null) => ({ title, year_built });
  const out = orderForTrail([b("Z", null), b("B", "1910"), b("A", "1910"), b("C", "1890")], "ro");
  assert.deepEqual(out.map((x) => x.title), ["C", "A", "B", "Z"]);
});

test("architectsWithTrail keeps Architects with 2+ Buildings, sorted by name", () => {
  const a = arch("1", "Zed"), b = arch("2", "Alfa"), c = arch("3", "Solo");
  const buildings = [{ architects: [a, b] }, { architects: [a, b] }, { architects: [c] }];
  assert.deepEqual(architectsWithTrail(buildings).map((x) => x.name), ["Alfa", "Zed"]);
});

test("filterByArchitect", () => {
  const a = arch("1", "A");
  const buildings = [{ id: "x", architects: [a] }, { id: "y", architects: [] }];
  assert.deepEqual(filterByArchitect(buildings, "1").map((x) => x.id), ["x"]);
  assert.equal(filterByArchitect(buildings, undefined).length, 2);
});

test("resolveArchitectNames matches ignoring case and diacritics, reports unknown", () => {
  const list = [arch("1", "Ioan Oprișescu")];
  const { ids, unknown } = resolveArchitectNames(["ioan oprisescu", "Nimeni"], list);
  assert.deepEqual(ids, ["1"]);
  assert.deepEqual(unknown, ["Nimeni"]);
});

test("embeddedArchitects flattens the embed", () => {
  const a = arch("1", "A");
  assert.deepEqual(embeddedArchitects([{ architects: a }, { architects: null }]), [a]);
  assert.deepEqual(embeddedArchitects(null), []);
});

import { embeddedArchitectNames, findArchitectIds } from "../src/lib/mcp/tools/architect-helpers.ts";

test("embeddedArchitectNames sorts names and skips empty embeds", () => {
  const rows = [{ architects: { name: "Zed" } }, { architects: null }, { architects: { name: "Alfa" } }];
  assert.deepEqual(embeddedArchitectNames(rows), ["Alfa", "Zed"]);
  assert.deepEqual(embeddedArchitectNames(undefined), []);
});

test("findArchitectIds leaves architects untouched when none are given", async () => {
  assert.deepEqual(await findArchitectIds({} as never, undefined), {});
});

test("findArchitectIds reports unknown names without creating anything", async () => {
  const supabase = {
    from: () => ({ select: async () => ({ data: [arch("1", "Alfa")], error: null }) }),
  };
  const found = await findArchitectIds(supabase as never, ["alfa", "Nimeni"]);
  assert.ok("error" in found && /Nimeni/.test(found.error));
});
