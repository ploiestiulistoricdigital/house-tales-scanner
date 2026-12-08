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

/** What to look for on a map: the Location, or else the Romanian Address. */
function mapsQuery(location: string | null | undefined, address: string | null | undefined): string | null {
  if (location) return location.replace(/\s/g, "");
  const text = address?.trim();
  if (!text) return null;
  const plain = text.normalize("NFD").replace(/\p{M}/gu, "");
  return /ploiesti/i.test(plain) ? text : `${text}, Ploiești`;
}

/** The Google Maps page for the place, to open outside this site. */
export function mapsUrl(location: string | null | undefined, address: string | null | undefined): string | null {
  const query = mapsQuery(location, address);
  return query && `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

/** The same place as a map that can be shown inside a page; needs no API key. */
export function mapsEmbedUrl(
  location: string | null | undefined,
  address: string | null | undefined,
  lang: string,
): string | null {
  const query = mapsQuery(location, address);
  return query && `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=17&hl=${lang}&output=embed`;
}

/** Google Maps directions to the place. */
export function directionsUrl(location: string | null | undefined, address: string | null | undefined): string | null {
  const query = mapsQuery(location, address);
  return query && `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}`;
}
