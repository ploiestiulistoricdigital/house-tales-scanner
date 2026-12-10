import { describe, expect, test } from "bun:test";
import { nextImagePosition } from "../src/lib/building-images";
import { imageUrl, imageUrlOrEmpty } from "../src/lib/image-url";

describe("imageUrl", () => {
  test("accepts http and https", () => {
    expect(imageUrl.safeParse("https://x.supabase.co/storage/v1/object/public/a.jpg").success).toBe(true);
    expect(imageUrl.safeParse("http://example.com/a.png").success).toBe(true);
    expect(imageUrl.safeParse("HTTPS://EXAMPLE.COM/a.png").success).toBe(true);
  });

  test("rejects every other scheme, in any letter case", () => {
    for (const url of [
      "javascript:alert(1)",
      "JavaScript:alert(1)",
      "data:text/html,<script>alert(1)</script>",
      "vbscript:msgbox(1)",
      "file:///etc/passwd",
      "ftp://example.com/a.png",
      "blob:https://example.com/1234",
    ]) {
      expect(imageUrl.safeParse(url).success).toBe(false);
    }
  });

  test("rejects text that is not a URL, and empty text", () => {
    expect(imageUrl.safeParse("not a url").success).toBe(false);
    expect(imageUrl.safeParse("/relative/path.jpg").success).toBe(false);
    expect(imageUrl.safeParse("").success).toBe(false);
  });

  test("rejects a URL longer than 2000 characters", () => {
    const long = `https://example.com/${"a".repeat(1990)}`;
    expect(imageUrl.safeParse(long).success).toBe(false);
    expect(imageUrl.safeParse(long.slice(0, 2000)).success).toBe(true);
  });
});

describe("imageUrlOrEmpty", () => {
  test("allows the empty string, nothing else new", () => {
    expect(imageUrlOrEmpty.safeParse("").success).toBe(true);
    expect(imageUrlOrEmpty.safeParse("https://example.com/a.png").success).toBe(true);
    expect(imageUrlOrEmpty.safeParse("javascript:alert(1)").success).toBe(false);
  });

  test("works with optional and nullable, as the server inputs use it", () => {
    const field = imageUrlOrEmpty.optional().nullable();
    expect(field.safeParse(undefined).success).toBe(true);
    expect(field.safeParse(null).success).toBe(true);
    expect(field.safeParse("").success).toBe(true);
    expect(field.safeParse("data:image/png;base64,AAAA").success).toBe(false);
  });
});

describe("nextImagePosition", () => {
  test("the first image is 0", () => {
    expect(nextImagePosition([])).toBe(0);
  });

  test("goes one after the highest order", () => {
    expect(nextImagePosition([0, 1, 2])).toBe(3);
  });

  test("a gap in the orders still goes after the maximum", () => {
    expect(nextImagePosition([0, 5])).toBe(6);
  });

  test("duplicates and unsorted orders are fine", () => {
    expect(nextImagePosition([3, 0, 3, 1])).toBe(4);
  });
});
