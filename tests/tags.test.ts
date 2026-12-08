// Run with: bun test tests/tags.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  embeddedTags,
  filterByTag,
  resolveTagNames,
  sortTags,
  tagName,
  tagsInUse,
  type Tag,
} from "../src/lib/tags.ts";

const tag = (
  id: string,
  name: string,
  name_en: string | null = null,
  name_fr: string | null = null,
): Tag => ({
  id,
  name,
  name_en,
  name_fr,
});

const muzeu = tag("1", "Muzeu", "Museum", "Musée");
const biserica = tag("2", "Biserică", "Church", "Église");
const han = tag("3", "Han");

test("tagName shows the name in the visitor's language", () => {
  assert.equal(tagName(muzeu, "ro"), "Muzeu");
  assert.equal(tagName(muzeu, "en"), "Museum");
  assert.equal(tagName(muzeu, "fr"), "Musée");
});

test("tagName falls back to Romanian when a translation is missing or blank", () => {
  assert.equal(tagName(han, "en"), "Han");
  assert.equal(tagName(tag("4", "Han", "  ", ""), "fr"), "Han");
});

test("sortTags orders by the displayed name, not the Romanian one", () => {
  assert.deepEqual(
    sortTags([muzeu, han, biserica], "ro").map((t) => t.id),
    ["2", "3", "1"],
  );
  assert.deepEqual(
    sortTags([muzeu, han, biserica], "en").map((t) => t.id),
    ["2", "3", "1"],
  );
  assert.deepEqual(
    sortTags([muzeu, han, biserica], "fr").map((t) => t.id),
    ["2", "3", "1"],
  );
  const zid = tag("5", "Zid", "Apple");
  assert.deepEqual(
    sortTags([muzeu, zid], "en").map((t) => t.id),
    ["5", "1"],
  );
});

test("tagsInUse lists each carried tag once, sorted, and nothing else", () => {
  const buildings = [{ tags: [muzeu, han] }, { tags: [muzeu] }, { tags: [] }];
  assert.deepEqual(
    tagsInUse(buildings, "ro").map((t) => t.id),
    ["3", "1"],
  );
});

test("filterByTag keeps only buildings carrying the tag", () => {
  const a = { slug: "a", tags: [muzeu, han] };
  const b = { slug: "b", tags: [han] };
  assert.deepEqual(filterByTag([a, b], "1"), [a]);
  assert.deepEqual(filterByTag([a, b], undefined), [a, b]);
});

test("resolveTagNames matches Romanian names ignoring case and surrounding space", () => {
  assert.deepEqual(resolveTagNames(["  muzeu ", "BISERICĂ"], [muzeu, biserica]), {
    ids: ["1", "2"],
    unknown: [],
  });
});

test("resolveTagNames reports names that are not existing tags", () => {
  assert.deepEqual(resolveTagNames(["Muzeu", "Castel", "Museum"], [muzeu]), {
    ids: ["1"],
    unknown: ["Castel", "Museum"],
  });
});

test("resolveTagNames does not repeat a tag", () => {
  assert.deepEqual(resolveTagNames(["Muzeu", "muzeu"], [muzeu]).ids, ["1"]);
});

test("embeddedTags unwraps the join rows and skips empty ones", () => {
  assert.deepEqual(embeddedTags([{ tags: muzeu }, { tags: null }]), [muzeu]);
  assert.deepEqual(embeddedTags(null), []);
});
