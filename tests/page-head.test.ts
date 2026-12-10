import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { pageHead, SITE_NAME, SITE_TITLE, type HeadMeta } from "../src/lib/page-head";

const value = (meta: HeadMeta[], key: string): string | undefined => {
  for (const m of meta) {
    if ("title" in m && key === "title") return m.title;
    if ("name" in m && m.name === key) return m.content;
    if ("property" in m && m.property === key) return m.content;
  }
  return undefined;
};

const keys = (meta: HeadMeta[]) =>
  meta.map((m) => ("title" in m ? "title" : "name" in m ? m.name : m.property));

describe("pageHead", () => {
  test("the site name is appended exactly once", () => {
    const { meta } = pageHead({ title: "Contact" });
    expect(value(meta, "title")).toBe(`Contact — ${SITE_NAME}`);
    expect(value(meta, "title")!.split(SITE_NAME)).toHaveLength(2);
  });

  test("exact uses the title as is", () => {
    const { meta } = pageHead({ title: SITE_TITLE, exact: true });
    expect(value(meta, "title")).toBe(SITE_TITLE);
  });

  test("title, og:title and twitter:title are always the same string", () => {
    for (const options of [{ title: "A" }, { title: "B", exact: true }, { title: "C", description: "d", image: "i.png" }]) {
      const { meta } = pageHead(options);
      expect(value(meta, "og:title")).toBe(value(meta, "title")!);
      expect(value(meta, "twitter:title")).toBe(value(meta, "title")!);
    }
  });

  test("the description tags are all present or all absent", () => {
    const withText = pageHead({ title: "A", description: "Despre clădire" }).meta;
    expect(["description", "og:description", "twitter:description"].map((k) => value(withText, k))).toEqual([
      "Despre clădire",
      "Despre clădire",
      "Despre clădire",
    ]);
    for (const description of [undefined, null, ""]) {
      const without = pageHead({ title: "A", description }).meta;
      expect(["description", "og:description", "twitter:description"].map((k) => value(without, k))).toEqual([
        undefined,
        undefined,
        undefined,
      ]);
    }
  });

  test("og:image and twitter:image come together or not at all", () => {
    const withImage = pageHead({ title: "A", image: "https://x.test/c.jpg" }).meta;
    expect(value(withImage, "og:image")).toBe("https://x.test/c.jpg");
    expect(value(withImage, "twitter:image")).toBe("https://x.test/c.jpg");
    for (const image of [undefined, null, ""]) {
      const without = pageHead({ title: "A", image }).meta;
      expect(value(without, "og:image")).toBeUndefined();
      expect(value(without, "twitter:image")).toBeUndefined();
    }
  });

  test("og:type defaults to website and can be overridden", () => {
    expect(value(pageHead({ title: "A" }).meta, "og:type")).toBe("website");
    expect(value(pageHead({ title: "A", type: "article" }).meta, "og:type")).toBe("article");
  });

  test("noindex adds the robots tag, and only then", () => {
    expect(value(pageHead({ title: "A", noindex: true }).meta, "robots")).toBe("noindex");
    expect(value(pageHead({ title: "A" }).meta, "robots")).toBeUndefined();
  });

  test("no name or property appears twice, whatever the options", () => {
    const all = pageHead({ title: "A", description: "d", image: "i", type: "article", noindex: true, exact: true });
    expect(new Set(keys(all.meta)).size).toBe(keys(all.meta).length);
  });
});

// A head written by hand drifts: the Building and story routes disagreed on
// descriptions and image tags, and the root's twitter:* defaults leaked into
// their previews. Routes build their head with pageHead.
describe("page-head guard", () => {
  const ROUTES = join(import.meta.dir, "..", "src", "routes");
  const files = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
      entry.isDirectory() ? files(join(dir, entry.name)) : /\.tsx?$/.test(entry.name) ? [join(dir, entry.name)] : [],
    );
  const routes = files(ROUTES);

  test("there are routes to scan", () => {
    expect(routes.length).toBeGreaterThan(20);
  });

  test("only the root writes og:title by hand", () => {
    const offenders = routes
      .filter((file) => !file.endsWith("__root.tsx"))
      .filter((file) => readFileSync(file, "utf8").includes("og:title"))
      .map((file) => relative(ROUTES, file));
    expect(offenders).toEqual([]);
  });
});
