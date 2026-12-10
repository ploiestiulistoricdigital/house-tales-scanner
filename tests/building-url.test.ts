import { describe, expect, test } from "bun:test";
import { blobToBase64, blobToDataUrl } from "../src/lib/blob";
import { buildingUrl, qrImageUrl } from "../src/lib/building-url";
import { PUBLIC_SITE_URL } from "../src/lib/site-url";

describe("buildingUrl", () => {
  test("is the site's /b/ page for the slug", () => {
    expect(buildingUrl("casa-dobrescu")).toBe(`${PUBLIC_SITE_URL}/b/casa-dobrescu`);
  });

  test("has no double slash after the site", () => {
    expect(buildingUrl("x").replace(/^https?:\/\//, "")).not.toContain("//");
  });
});

describe("qrImageUrl", () => {
  const parse = (preset: "print" | "preview" | "list") => new URL(qrImageUrl("casa", preset));

  test("print: 600x600, margin 20, png", () => {
    const url = parse("print");
    expect(url.origin + url.pathname).toBe("https://api.qrserver.com/v1/create-qr-code/");
    expect(url.searchParams.get("size")).toBe("600x600");
    expect(url.searchParams.get("margin")).toBe("20");
    expect(url.searchParams.get("format")).toBe("png");
  });

  test("preview: 300x300, margin 10, no format", () => {
    const url = parse("preview");
    expect(url.searchParams.get("size")).toBe("300x300");
    expect(url.searchParams.get("margin")).toBe("10");
    expect(url.searchParams.has("format")).toBe(false);
  });

  test("list: 300x300, margin 8, png", () => {
    const url = parse("list");
    expect(url.searchParams.get("size")).toBe("300x300");
    expect(url.searchParams.get("margin")).toBe("8");
    expect(url.searchParams.get("format")).toBe("png");
  });

  test("every preset encodes the Building's page", () => {
    for (const preset of ["print", "preview", "list"] as const) {
      expect(parse(preset).searchParams.get("data")).toBe(buildingUrl("casa"));
    }
  });

  test("the strings are exactly what the code built before", () => {
    const data = encodeURIComponent(`${PUBLIC_SITE_URL}/b/casa`);
    expect(qrImageUrl("casa", "print")).toBe(
      `https://api.qrserver.com/v1/create-qr-code/?size=600x600&margin=20&format=png&data=${data}`,
    );
    expect(qrImageUrl("casa", "preview")).toBe(
      `https://api.qrserver.com/v1/create-qr-code/?size=300x300&margin=10&data=${data}`,
    );
    expect(qrImageUrl("casa", "list")).toBe(
      `https://api.qrserver.com/v1/create-qr-code/?size=300x300&margin=8&format=png&data=${data}`,
    );
  });
});

describe("blobToDataUrl / blobToBase64", () => {
  test("a text blob", async () => {
    const blob = new Blob(["Bună ziua"], { type: "text/plain" });
    // The type is whatever the blob reports (some runtimes add a charset).
    expect(await blobToDataUrl(blob)).toBe(`data:${blob.type};base64,${Buffer.from("Bună ziua").toString("base64")}`);
  });

  test("a binary blob with high bytes", async () => {
    const bytes = Uint8Array.from([0, 1, 127, 128, 200, 255]);
    const blob = new Blob([bytes], { type: "image/png" });
    expect(await blobToBase64(blob)).toBe(Buffer.from(bytes).toString("base64"));
    expect(await blobToDataUrl(blob)).toBe(`data:image/png;base64,${Buffer.from(bytes).toString("base64")}`);
  });

  test("an empty blob, with no type", async () => {
    expect(await blobToBase64(new Blob([]))).toBe("");
    expect(await blobToDataUrl(new Blob([]))).toBe("data:application/octet-stream;base64,");
  });

  test("a blob over 64 KB, so the chunking is covered", async () => {
    const bytes = new Uint8Array(0x8000 * 3 + 123).map((_, i) => (i * 31) % 256);
    expect(await blobToBase64(new Blob([bytes]))).toBe(Buffer.from(bytes).toString("base64"));
  });

  test("a File is a blob", async () => {
    const file = new File(["abc"], "a.txt", { type: "text/plain" });
    expect(await blobToBase64(file)).toBe("YWJj");
  });
});
