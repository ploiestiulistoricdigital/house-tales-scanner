// sanitizeRichFields, and a guard that every entity declared in RICH_FIELDS is
// actually applied on the server and in its form.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { RICH_FIELDS } from "../src/lib/rich-fields";
import { sanitizeRichFields } from "../src/lib/rich-text";

const DIRTY = "<p onclick=x>hi</p><script>bad()</script>";
const CLEAN = "<p>hi</p>";

describe("sanitizeRichFields", () => {
  test("sanitizes the field and both language variants", () => {
    const out = sanitizeRichFields({ history: DIRTY, history_en: DIRTY, history_fr: DIRTY }, ["history"]);
    expect(out).toEqual({ history: CLEAN, history_en: CLEAN, history_fr: CLEAN });
  });

  test("leaves null and undefined alone", () => {
    const out = sanitizeRichFields({ history: null, history_en: undefined, history_fr: DIRTY }, ["history"]);
    expect(out.history).toBeNull();
    expect(out.history_en).toBeUndefined();
    expect(out.history_fr).toBe(CLEAN);
  });

  test("keeps absent keys absent", () => {
    const out = sanitizeRichFields({ history: DIRTY }, ["history"]);
    expect(Object.keys(out)).toEqual(["history"]);
  });

  test("leaves other fields unchanged, even if they look like html", () => {
    const out = sanitizeRichFields({ name: DIRTY, history: DIRTY }, ["history"]);
    expect(out.name).toBe(DIRTY);
  });

  test("does not modify its input", () => {
    const input = { history: DIRTY };
    sanitizeRichFields(input, ["history"]);
    expect(input.history).toBe(DIRTY);
  });

  test("an empty string stays empty", () => {
    expect(sanitizeRichFields({ description: "" }, ["description"])).toEqual({ description: "" });
  });

  test("covers several fields", () => {
    const out = sanitizeRichFields({ name: DIRTY, role_en: DIRTY, sort_order: 3 }, ["name", "role"]);
    expect(out).toEqual({ name: CLEAN, role_en: CLEAN, sort_order: 3 });
  });
});

const src = (path: string) => readFileSync(join(import.meta.dir, "..", "src", path), "utf8");

// Where each declared entity must be applied: the server file that saves it,
// and the form that edits and translates it.
const APPLIED: Record<keyof typeof RICH_FIELDS, { server: string[]; form: string[] }> = {
  building: { server: ["lib/building-save.ts"], form: ["components/BuildingForm.tsx"] },
  heritage_item: { server: ["lib/heritage-items.functions.ts"], form: ["components/HeritageItemForm.tsx"] },
  about_content: { server: ["lib/about.functions.ts"], form: ["components/AboutContentForm.tsx"] },
  team_member: { server: ["lib/about.functions.ts"], form: ["components/TeamMemberForm.tsx"] },
  istoria: { server: ["lib/istoria.functions.ts"], form: [] },
};

describe("RICH_FIELDS is applied", () => {
  test("every declared entity has a place to check", () => {
    expect(Object.keys(APPLIED).sort()).toEqual(Object.keys(RICH_FIELDS).sort());
  });

  for (const [entity, { server, form }] of Object.entries(APPLIED)) {
    test(`${entity} is sanitized on the server through its declaration`, () => {
      for (const file of server) {
        expect(src(file)).toContain(`sanitizeRichFields(`);
        expect(src(file)).toContain(`RICH_FIELDS.${entity}`);
      }
    });

    test(`${entity} takes its form flags from its declaration`, () => {
      for (const file of form) expect(src(file)).toContain(`RICH_FIELDS.${entity}`);
    });
  }

  test("no form or server file keeps its own list of rich fields", () => {
    for (const file of [
      "components/BuildingForm.tsx",
      "components/HeritageItemForm.tsx",
      "components/AboutContentForm.tsx",
      "components/TeamMemberForm.tsx",
      "lib/building-save.ts",
      "lib/heritage-items.functions.ts",
      "lib/about.functions.ts",
      "lib/istoria.functions.ts",
    ]) {
      expect(src(file)).not.toMatch(/RICH_TEXT_FIELDS|const HISTORY\b|\bsanitize(Descriptions|AboutContent|TeamMember)\b/);
    }
  });
});
