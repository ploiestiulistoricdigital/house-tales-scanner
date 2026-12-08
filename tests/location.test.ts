import { describe, expect, test } from "bun:test";
import { mapsEmbedUrl, mapsUrl, normalizeLocation } from "../src/lib/location";

const search = (query: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

describe("normalizeLocation", () => {
  test("accepts coordinates copied from Google Maps", () => {
    expect(normalizeLocation("44.9416, 26.0225")).toBe("44.9416, 26.0225");
    expect(normalizeLocation("  44.941612345,26.022512345 ")).toBe("44.941612345, 26.022512345");
    expect(normalizeLocation("-33.8568, -70.6483")).toBe("-33.8568, -70.6483");
  });

  test("an empty value means no Location", () => {
    expect(normalizeLocation("")).toBeNull();
    expect(normalizeLocation("   ")).toBeNull();
  });

  test("rejects anything else", () => {
    for (const bad of [
      "https://maps.app.goo.gl/abc",
      "44.9416",
      "44,9416, 26,0225",
      "44.9416 26.0225",
      "91, 26",
      "44, 181",
      "Strada Republicii 5",
    ]) {
      expect(normalizeLocation(bad)).toBeUndefined();
    }
  });
});

describe("mapsUrl", () => {
  test("uses the Location when there is one", () => {
    expect(mapsUrl("44.9416, 26.0225", "Strada Republicii 5")).toBe(search("44.9416,26.0225"));
    expect(mapsUrl("44.9416, 26.0225", null)).toBe(search("44.9416,26.0225"));
  });

  test("otherwise searches the Address, adding the town", () => {
    expect(mapsUrl(null, "Strada Republicii 5")).toBe(search("Strada Republicii 5, Ploiești"));
  });

  test("does not repeat the town, however it is spelled", () => {
    for (const address of ["Str. X 1, Ploiești", "Str. X 1, PLOIESTI", "Str. X 1, Ploieşti"]) {
      expect(mapsUrl(null, address)).toBe(search(address));
    }
  });

  test("gives no link without a Location or an Address", () => {
    expect(mapsUrl(null, null)).toBeNull();
    expect(mapsUrl(null, "  ")).toBeNull();
  });
});

describe("mapsEmbedUrl", () => {
  const embed = (query: string, lang: string) =>
    `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=17&hl=${lang}&output=embed`;

  test("shows the same place as the link, in the visitor's language", () => {
    expect(mapsEmbedUrl("44.9416, 26.0225", "Strada Republicii 5", "fr")).toBe(embed("44.9416,26.0225", "fr"));
    expect(mapsEmbedUrl(null, "Strada Republicii 5", "ro")).toBe(embed("Strada Republicii 5, Ploiești", "ro"));
  });

  test("gives no map without a Location or an Address", () => {
    expect(mapsEmbedUrl(null, null, "ro")).toBeNull();
  });
});
