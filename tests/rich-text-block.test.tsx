import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { RichText } from "../src/components/RichText";
import { richBlocks } from "../src/lib/rich-text";

describe("richBlocks", () => {
  test("markup comes back sanitized", () => {
    expect(richBlocks("<p onclick=x>hi</p><script>bad()</script>")).toEqual({ kind: "html", html: "<p>hi</p>" });
  });

  test("plain text splits on blank lines", () => {
    expect(richBlocks("one\n\ntwo\n  \nthree")).toEqual({ kind: "paragraphs", paragraphs: ["one", "two", "three"] });
  });

  test("a single newline stays inside its paragraph", () => {
    expect(richBlocks("one\ntwo")).toEqual({ kind: "paragraphs", paragraphs: ["one\ntwo"] });
  });

  test("empty paragraphs are dropped", () => {
    expect(richBlocks("")).toEqual({ kind: "paragraphs", paragraphs: [] });
    expect(richBlocks("\n\n\n\none")).toEqual({ kind: "paragraphs", paragraphs: ["one"] });
  });

  test("a < that is not markup does not make it html", () => {
    expect(richBlocks("2 < 3 and 5 > 4")).toEqual({ kind: "paragraphs", paragraphs: ["2 < 3 and 5 > 4"] });
  });
});

describe("<RichText>", () => {
  const html = (node: React.ReactElement) => renderToStaticMarkup(node);

  test("markup is injected, sanitized", () => {
    const out = html(<RichText value={"<p>hi</p><script>bad()</script>"} className="x" />);
    expect(out).toBe('<div class="x"><p>hi</p></div>');
    expect(out).not.toContain("script");
  });

  test("plain text becomes one <p> per paragraph, and is escaped", () => {
    const out = html(<RichText value={"one\n\n2 < 3"} />);
    expect(out).toBe("<div><p>one</p><p>2 &lt; 3</p></div>");
  });

  test("pre-line keeps the text as it is, with a whitespace class", () => {
    const out = html(<RichText value={"a\nb"} className="name" plain="pre-line" />);
    expect(out).toBe('<div class="name whitespace-pre-line">a\nb</div>');
  });

  test("pre-line still sanitizes markup", () => {
    const out = html(<RichText value={"<p onclick=x>A</p>"} plain="pre-line" />);
    expect(out).toBe("<div><p>A</p></div>");
  });
});
