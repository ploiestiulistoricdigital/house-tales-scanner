import { describe, expect, test } from "bun:test";
import { directionsUrl } from "../src/lib/location";
import { groupByPoint, markerLabel, pointFor, trailIcon } from "../src/lib/trail";

describe("pointFor", () => {
  test("a Location gives an exact marker, even with an Approximate location", () => {
    expect(pointFor({ location: "44.9, 26.0", approximate_location: "1, 2" })).toEqual({
      lat: 44.9,
      lng: 26,
      approximate: false,
    });
  });

  test("an Approximate location gives an approximate marker", () => {
    expect(pointFor({ location: null, approximate_location: "1, 2" })).toEqual({
      lat: 1,
      lng: 2,
      approximate: true,
    });
  });

  test("neither gives no marker", () => {
    expect(pointFor({ location: null, approximate_location: null })).toBeNull();
  });
});

describe("groupByPoint", () => {
  const building = (
    id: string,
    location: string | null,
    approximate_location: string | null = null,
  ) => ({
    id,
    location,
    approximate_location,
  });

  test("Buildings sharing a point share one marker and all stay in it", () => {
    const groups = groupByPoint([
      building("a", "1, 2"),
      building("b", null, "1.0, 2.0"),
      building("c", null, "3, 4"),
      building("d", null),
    ]);
    expect(groups.map((g) => [g.approximate, g.items.map((i) => i.building.id)])).toEqual([
      [false, ["a", "b"]],
      [true, ["c"]],
    ]);
    expect(groups[0].items.map((i) => i.approximate)).toEqual([false, true]);
  });
});

describe("directionsUrl", () => {
  const to = (d: string) =>
    `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(d)}`;

  test("goes to the Location, or else lets Google find the Address", () => {
    expect(directionsUrl("44.9, 26.0", "Strada A")).toBe(to("44.9,26.0"));
    expect(directionsUrl(null, "Strada A")).toBe(to("Strada A, Ploiești"));
    expect(directionsUrl(null, null)).toBeNull();
  });
});

describe("trailIcon", () => {
  test("picks the icon from the Romanian Tag name, ignoring case and diacritics", () => {
    expect(trailIcon("Biserică")).toBe("church");
    expect(trailIcon("Casă istorică")).toBe("house");
    expect(trailIcon("case memoriale")).toBe("house");
    expect(trailIcon("Monument istoric")).toBe("monument");
  });

  test("any other Tag gets the plain pin", () => {
    expect(trailIcon("Școală")).toBe("pin");
    expect(trailIcon("Cascadă")).toBe("pin");
  });
});

describe("markerLabel", () => {
  test("names the first Building and counts the others at the same point", () => {
    expect(markerLabel(["Casa A"])).toBe("Casa A");
    expect(markerLabel(["Casa A", "Casa B", "Casa C"])).toBe("Casa A +2");
  });
});
