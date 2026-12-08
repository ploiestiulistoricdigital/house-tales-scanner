import { describe, expect, test } from "bun:test";
import { searchPeople } from "../src/lib/personality-search";

const people = [
  { name: "Ana Predescu", text: "Profesoară de arte. A fost căsătorită cu un avocat." },
  { name: "Alexandru Ștefaniu", text: "Medic, născut în Focșani. A luat parte la război." },
  { name: "Constantin Avocatu", text: "Inginer petrolist." },
];

const names = (query: string) => searchPeople(people, query).map((r) => r.item.name);
const marked = (query: string) =>
  searchPeople(people, query).map(
    (r) => r.fragment?.filter((s) => s.match).map((s) => s.text) ?? null,
  );

describe("searchPeople", () => {
  test("an empty query keeps everyone, in order, with no fragment", () => {
    expect(names("  ")).toEqual(people.map((p) => p.name));
    expect(marked("")).toEqual([null, null, null]);
  });

  test("ignores capitals and diacritics", () => {
    expect(names("STEFANIU")).toEqual(["Alexandru Ștefaniu"]);
    expect(names("profesoara")).toEqual(["Ana Predescu"]);
  });

  test("matches only from the beginning of a word", () => {
    expect(names("arte")).toEqual(["Ana Predescu"]);
    expect(names("escu")).toEqual([]);
  });

  test("every word must be found, in any order, across name and biography", () => {
    expect(names("medic alex")).toEqual(["Alexandru Ștefaniu"]);
    expect(names("medic ana")).toEqual([]);
  });

  test("name matches come first", () => {
    expect(names("avoca")).toEqual(["Constantin Avocatu", "Ana Predescu"]);
  });

  test("a biography match gives a fragment marking the whole word", () => {
    expect(marked("avoca")).toEqual([null, ["avocat"]]);
    expect(marked("ana arte")).toEqual([["arte"]]);
  });

  test("a long biography is cut around the first match", () => {
    const text = `${"cuvânt ".repeat(40)}Ploiești ${"altceva ".repeat(40)}`;
    const [{ fragment }] = searchPeople([{ name: "X", text }], "ploie");
    const shown = fragment!.map((s) => s.text).join("");
    expect(shown.startsWith("…cuvânt")).toBe(true);
    expect(shown.endsWith("altceva…")).toBe(true);
    expect(shown.indexOf("Ploiești")).toBeLessThan(40);
    expect(shown.length).toBeLessThan(180);
  });
});
