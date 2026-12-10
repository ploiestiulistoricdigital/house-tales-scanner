import { describe, expect, test } from "bun:test";
import { chunkRichText } from "../src/lib/rich-text";
import { chunkText } from "../src/lib/text-chunks";

describe("chunkText", () => {
  test("keeps short text as one chunk", () => {
    expect(chunkText("one\n\ntwo")).toEqual(["one\n\ntwo"]);
  });

  test("packs paragraphs up to the limit", () => {
    expect(chunkText("one\n\ntwo\n\nthree", 9)).toEqual(["one\n\ntwo", "three"]);
  });

  test("cuts an over-long paragraph at a sentence end", () => {
    expect(chunkText("Aaaa bbb. Cccc ddd. Eeee fff.", 20)).toEqual([
      "Aaaa bbb. Cccc ddd.",
      "Eeee fff.",
    ]);
  });

  test("cuts at the limit when there is no sentence end to use", () => {
    expect(chunkText("x".repeat(25), 10)).toEqual(["x".repeat(10), "x".repeat(10), "x".repeat(5)]);
  });
});

describe("chunkRichText", () => {
  test("keeps short markup as one chunk", () => {
    expect(chunkRichText("<p>aaaa</p><p>bbbb</p>", 100)).toEqual(["<p>aaaa</p>\n\n<p>bbbb</p>"]);
  });

  test("splits only on block boundaries, never inside a tag", () => {
    const chunks = chunkRichText("<p>aaaa</p><p>bbbb</p><ul><li>c</li></ul>", 12);
    expect(chunks).toEqual(["<p>aaaa</p>", "<p>bbbb</p>", "<ul><li>c</li></ul>"]);
    for (const chunk of chunks) expect(chunk.match(/</g)?.length).toBe(chunk.match(/>/g)?.length);
  });
});
