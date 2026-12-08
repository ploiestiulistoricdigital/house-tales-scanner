// A Building's Location is stored as "latitude, longitude", the form Google Maps
// gives when you copy a point.
const COORDINATES = /^(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)$/;

export const LOCATION_ERROR = "Expected coordinates like 44.9416, 26.0225";

/** The stored form of a Location, null for an empty value, undefined if invalid. */
export function normalizeLocation(input: string): string | null | undefined {
  const value = input.trim();
  if (!value) return null;
  const match = COORDINATES.exec(value);
  if (!match) return undefined;
  const [, lat, lng] = match;
  if (Math.abs(Number(lat)) > 90 || Math.abs(Number(lng)) > 180) return undefined;
  return `${lat}, ${lng}`;
}

/** Google Maps at the Location, or else a search for the Romanian Address. */
export function mapsUrl(location: string | null | undefined, address: string | null | undefined): string | null {
  let query = location?.replace(/\s/g, "");
  if (!query) {
    const text = address?.trim();
    if (!text) return null;
    const plain = text.normalize("NFD").replace(/\p{M}/gu, "");
    query = /ploiesti/i.test(plain) ? text : `${text}, Ploiești`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
