// Pure rules for where a Trail's Buildings go on the map.

export type Placeable = { location: string | null; approximate_location: string | null };
export type Point = { lat: number; lng: number; approximate: boolean };

/** Where a Building's marker goes: its Location, else its Approximate location. */
export function pointFor({ location, approximate_location }: Placeable): Point | null {
  const value = location ?? approximate_location;
  if (!value) return null;
  const [lat, lng] = value.split(",").map(Number);
  return { lat, lng, approximate: !location };
}

export type MarkerGroup<B> = Point & { items: { building: B; approximate: boolean }[] };

/**
 * One marker per point, so Buildings sharing it (common for street-level
 * lookups) do not hide each other. It is approximate only if all of them are.
 */
export function groupByPoint<B extends Placeable>(buildings: B[]): MarkerGroup<B>[] {
  const groups = new Map<string, MarkerGroup<B>>();
  for (const building of buildings) {
    const point = pointFor(building);
    if (!point) continue;
    const key = `${point.lat},${point.lng}`;
    const group = groups.get(key) ?? { ...point, items: [] };
    group.approximate &&= point.approximate;
    group.items.push({ building, approximate: point.approximate });
    groups.set(key, group);
  }
  return [...groups.values()];
}

export type TrailIcon = "church" | "house" | "monument" | "pin";

/** The marker icon for a Tag, going by its Romanian name. */
export function trailIcon(tagName: string): TrailIcon {
  const name = tagName.normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase();
  if (name.startsWith("biseric")) return "church";
  if (/^cas[ae]\b/.test(name)) return "house";
  if (name.startsWith("monument")) return "monument";
  return "pin";
}

/** The text next to a marker: one name, plus how many more share the point. */
export function markerLabel(titles: string[]): string {
  const [first, ...rest] = titles;
  return rest.length ? `${first} +${rest.length}` : first;
}
