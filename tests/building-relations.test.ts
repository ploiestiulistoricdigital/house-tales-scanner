// Run with: bun test tests/building-relations.test.ts
import { describe, expect, test } from "bun:test";
import {
  ARCHITECT_COLUMNS,
  ARCHITECT_EMBED,
  ARCHITECT_IDS_EMBED,
  ARCHITECT_NAMES_EMBED,
  TAG_COLUMNS,
  TAG_EMBED,
  TAG_IDS_EMBED,
  TAG_NAMES_EMBED,
  architectEmbed,
  architectIds,
  architectNames,
  flattenArchitects,
  flattenTags,
  matchNames,
  tagIds,
  tagNames,
} from "../src/lib/building-relations";
import { resolveArchitectNames } from "../src/lib/architects";
import { resolveTagNames } from "../src/lib/tags";

describe("fragments", () => {
  // Any change to a select shows up here, so it is seen in review.
  test("are the exact select strings the callers use", () => {
    expect(TAG_COLUMNS).toBe("id, name, name_en, name_fr");
    expect(ARCHITECT_COLUMNS).toBe("id, name, slug, personality_id");
    expect(TAG_EMBED).toBe("building_tags(tags(id, name, name_en, name_fr))");
    expect(TAG_NAMES_EMBED).toBe("building_tags(tags(name))");
    expect(TAG_IDS_EMBED).toBe("building_tags(tag_id)");
    expect(ARCHITECT_EMBED).toBe("building_architects(architects(id, name, slug, personality_id))");
    expect(ARCHITECT_NAMES_EMBED).toBe("building_architects(architects(name))");
    expect(ARCHITECT_IDS_EMBED).toBe("building_architects(architect_id)");
  });

  test("the Architect embed takes something more to select", () => {
    expect(architectEmbed("building_architects(count)")).toBe(
      "building_architects(architects(id, name, slug, personality_id, building_architects(count)))",
    );
    expect(architectEmbed("personality:heritage_items!personality_id(slug)")).toBe(
      "building_architects(architects(id, name, slug, personality_id, personality:heritage_items!personality_id(slug)))",
    );
  });
});

describe("flatteners", () => {
  const tag = { id: "t1", name: "Muzeu", name_en: null, name_fr: null };
  const architect = { id: "a1", name: "A", slug: "a", personality_id: null };

  test("full objects skip empty embeds", () => {
    expect(flattenTags([{ tags: tag }, { tags: null }])).toEqual([tag]);
    expect(flattenTags(null)).toEqual([]);
    expect(flattenArchitects([{ architects: architect }, { architects: null }])).toEqual([
      architect,
    ]);
    expect(flattenArchitects(undefined)).toEqual([]);
  });

  test("names are sorted in Romanian and skip empty embeds", () => {
    expect(
      tagNames([{ tags: { name: "Zed" } }, { tags: null }, { tags: { name: "Alfa" } }]),
    ).toEqual(["Alfa", "Zed"]);
    expect(tagNames(undefined)).toEqual([]);
    expect(
      architectNames([
        { architects: { name: "Șerban" } },
        { architects: { name: "Sandu" } },
        { architects: null },
      ]),
    ).toEqual(["Sandu", "Șerban"]);
    expect(architectNames(null)).toEqual([]);
  });

  test("ids come straight from the join rows", () => {
    expect(tagIds([{ tag_id: "t1" }, { tag_id: "t2" }])).toEqual(["t1", "t2"]);
    expect(tagIds(null)).toEqual([]);
    expect(architectIds([{ architect_id: "a1" }])).toEqual(["a1"]);
    expect(architectIds(undefined)).toEqual([]);
  });
});

describe("matchNames", () => {
  const items = [
    { id: "1", name: "Grădină" },
    { id: "2", name: "Muzeu" },
  ];

  test("ignores case and surrounding space", () => {
    expect(matchNames(["  muzeu ", "GRĂDINĂ"], items)).toEqual({
      ids: ["2", "1"],
      unknown: [],
      ambiguous: [],
    });
  });

  test("folds diacritics in both directions", () => {
    expect(matchNames(["Gradina"], items).ids).toEqual(["1"]);
    expect(matchNames(["Muzeu"], [{ id: "9", name: "Múzeu" }]).ids).toEqual(["9"]);
  });

  test("reports names that match nothing", () => {
    expect(matchNames(["Castel"], items)).toEqual({ ids: [], unknown: ["Castel"], ambiguous: [] });
  });

  test("an exact match wins over a folded one", () => {
    const both = [
      { id: "1", name: "Casă" },
      { id: "2", name: "Casa" },
    ];
    expect(matchNames(["Casa"], both)).toEqual({ ids: ["2"], unknown: [], ambiguous: [] });
    expect(matchNames(["Casă"], both)).toEqual({ ids: ["1"], unknown: [], ambiguous: [] });
  });

  test("a name that folds to more than one entry is ambiguous, never guessed", () => {
    const both = [
      { id: "1", name: "Casă" },
      { id: "2", name: "Cásă" },
    ];
    expect(matchNames(["Casa"], both)).toEqual({ ids: [], unknown: [], ambiguous: ["Casa"] });
  });

  test("does not repeat an id", () => {
    expect(matchNames(["Muzeu", "muzeu"], items).ids).toEqual(["2"]);
  });

  test("Tags and Architects match by the same rule", () => {
    // The MCP caller used to get "Gradina" for an Architect but not for a Tag.
    const tag = { id: "t", name: "Grădină", name_en: null, name_fr: null };
    const architect = { id: "a", name: "Grădină", slug: "gradina", personality_id: null };
    expect(resolveTagNames(["Gradina"], [tag]).ids).toEqual(["t"]);
    expect(resolveArchitectNames(["Gradina"], [architect]).ids).toEqual(["a"]);
  });
});
