// translate-field through its interface, with a stub translator.
import { describe, expect, test } from "bun:test";
import {
  fillLanguage,
  translateField,
  type Lang,
  type Translator,
} from "../src/lib/translate-field";

const paragraphs = (n: number) =>
  Array.from({ length: n }, (_, i) => String(i).repeat(1000)).join("\n\n");
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe("translateField", () => {
  test("a short text is one call with the text as given", async () => {
    const calls: [string, Lang][] = [];
    const translate: Translator = async (text, target) => (
      calls.push([text, target]),
      { text: `T:${text}` }
    );
    expect(await translateField(translate, "Bună ziua", "en", { rich: false })).toBe("T:Bună ziua");
    expect(calls).toEqual([["Bună ziua", "en"]]);
  });

  test("several chunks keep their order", async () => {
    const translate: Translator = async (text) => {
      await sleep(text.startsWith("0") ? 15 : 1);
      return { text: `T${text[0]}` };
    };
    expect(await translateField(translate, paragraphs(5), "fr", { rich: false })).toBe(
      "T0\n\nT1\n\nT2\n\nT3\n\nT4",
    );
  });

  test("never runs more than three requests at once", async () => {
    let active = 0;
    let peak = 0;
    const translate: Translator = async (text) => {
      peak = Math.max(peak, ++active);
      await sleep(5);
      active--;
      return { text };
    };
    await translateField(translate, paragraphs(8), "en", { rich: false });
    expect(peak).toBe(3);
  });

  test("rich results are sanitized after joining, plain ones are left alone", async () => {
    const dirty = "<p onclick=x>hi</p><script>bad()</script>";
    const translate: Translator = async () => ({ text: dirty });
    expect(await translateField(translate, "<p>x</p>", "en", { rich: true })).toBe("<p>hi</p>");
    expect(await translateField(translate, "x", "en", { rich: false })).toBe(dirty);
  });

  test("rich text is split on block boundaries and sanitized once joined", async () => {
    const html = `<p>${"a".repeat(1000)}</p><p>${"b".repeat(1000)}</p>`;
    const translate: Translator = async (text) => ({ text: `${text}<script>x</script>` });
    const out = await translateField(translate, html, "en", { rich: true });
    expect(out).toBe(`<p>${"a".repeat(1000)}</p>\n\n<p>${"b".repeat(1000)}</p>`);
  });

  test("the first failure stops new chunks and rejects with that error", async () => {
    const calls: string[] = [];
    const translate: Translator = async (text) => {
      calls.push(text[0]);
      if (text.startsWith("1")) throw new Error("boom");
      await sleep(20);
      return { text };
    };
    await expect(translateField(translate, paragraphs(8), "en", { rich: false })).rejects.toThrow(
      "boom",
    );
    // three were in flight; none of the other five started
    expect(calls).toEqual(["0", "1", "2"]);
  });
});

describe("fillLanguage", () => {
  const values: Record<string, string> = {
    name: "Casa",
    name_en: "",
    name_fr: "",
    address: "",
    address_en: "Old Street",
    address_fr: "",
    history: "",
    history_en: "",
    history_fr: "",
  };
  const read = (field: string, lang: Lang) =>
    values[lang === "ro" ? field : `${field}_${lang}`] ?? "";
  const translate: Translator = async (text, target) => ({ text: `${target}:${text}` });
  const fields = [
    { name: "name", rich: false },
    { name: "address", rich: false },
    { name: "history", rich: true },
  ];

  test("translates from Romanian, else from the other language, and skips empty fields", async () => {
    const out = await fillLanguage(translate, { fields, read, target: "fr" });
    expect(out.results).toEqual([
      { field: "name", text: "fr:Casa" },
      { field: "address", text: "fr:Old Street" },
    ]);
    expect(out).toMatchObject({ filled: 2, skipped: 1, errors: [] });
  });

  test("an error on one field is collected and the others still go on", async () => {
    const flaky: Translator = async (text, target) => {
      if (text === "Casa") throw new Error("no luck");
      return { text: `${target}:${text}` };
    };
    const out = await fillLanguage(flaky, { fields, read, target: "fr" });
    expect(out.errors).toEqual([{ field: "name", message: "no luck" }]);
    expect(out.results).toEqual([{ field: "address", text: "fr:Old Street" }]);
    expect(out).toMatchObject({ filled: 1, skipped: 1 });
  });

  test("when every field is empty, every field is skipped", async () => {
    const out = await fillLanguage(translate, { fields, read: () => "", target: "fr" });
    expect(out).toEqual({ results: [], errors: [], filled: 0, skipped: 3 });
  });
});
