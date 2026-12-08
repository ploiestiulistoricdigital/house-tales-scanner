// Works out a Building's Approximate location from its Romanian Address, using
// OpenStreetMap's Nominatim. Server and script use only: visitors' browsers
// never call it. https://operations.osmfoundation.org/policies/nominatim/
import { normalizeLocation } from "./location";

const ENDPOINT = "https://nominatim.openstreetmap.org/search";
const USER_AGENT = "ploiestiulistoricdigital/1.0 (+https://ploiestiulistoricdigital.ro)";
// A result this broad would put the marker in the middle of nowhere in particular.
const TOO_BROAD = ["city", "town", "municipality", "county", "state", "country", "postcode"];

const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const STREET =
  /^(str|strada|bd|bld|b-dul|bulevardul|calea|șos|sos|șoseaua|soseaua|piața|piata|p-ța|aleea|intrarea|splaiul)\.?(?=\s|$)/i;
const ABBREVIATIONS: [RegExp, string][] = [
  [/^str(\.\s*|\s+)/i, "Strada "],
  [/^(bd|bld|b-dul)(\.\s*|\s+)/i, "Bulevardul "],
  [/^[șs]os(\.\s*|\s+)/i, "Șoseaua "],
  [/^p-ța(\.\s*|\s+)/i, "Piața "],
];
const NUMBER_ALONE = /^(?:(?:nr|numărul)\.?\s*)?(\d{1,3}[a-z]?)$/i;

/** The street (house number first, as Nominatim wants it) named by an Address. */
export function streetQuery(address: string | null | undefined): string | null {
  const parts = (address ?? "")
    .split(",")
    .map((part) => part.replace(/\b\d{6}\b/, "").trim())
    .filter(
      (part) =>
        part && !/^((municipiul )?ploiesti|(jud(\.|etul)? )?prahova|romania)$/.test(fold(part)),
    );
  const part = parts.find((p) => STREET.test(p)) ?? parts.find((p) => !NUMBER_ALONE.test(p));
  if (!part) return null;

  let street = part.replace(/(\d[a-z]?)\s+ploie[sșş]ti$/i, "$1");
  let number = parts.map((p) => NUMBER_ALONE.exec(p)?.[1]).find(Boolean);
  const inline = /\s+nr\.?\s*(\d+[a-z]?).*$/i.exec(street) ?? /\s+(\d{1,3}[a-z]?)$/i.exec(street);
  if (inline) {
    number = inline[1];
    street = street.slice(0, inline.index);
  }
  for (const [short, full] of ABBREVIATIONS) street = street.replace(short, full);
  return number ? `${number} ${street}` : street;
}

// One request per second, however many saves arrive together.
let queue = Promise.resolve();
let lastRequest = 0;
function waitForTurn(): Promise<void> {
  queue = queue.then(async () => {
    const wait = lastRequest + 1000 - Date.now();
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
    lastRequest = Date.now();
  });
  return queue;
}

/** The point for an Address, or null when it cannot be found. Never throws. */
export async function lookupPoint(address: string): Promise<string | null> {
  const street = streetQuery(address);
  if (!street) return null;
  const params = new URLSearchParams({
    street,
    city: "Ploiești",
    countrycodes: "ro",
    format: "jsonv2",
    limit: "1",
  });
  try {
    await waitForTurn();
    const response = await fetch(`${ENDPOINT}?${params}`, {
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) throw new Error(`Nominatim answered ${response.status}`);
    const [hit] = (await response.json()) as { lat: string; lon: string; addresstype?: string }[];
    if (!hit || TOO_BROAD.includes(hit.addresstype ?? "")) return null;
    return normalizeLocation(`${hit.lat}, ${hit.lon}`) ?? null;
  } catch (error) {
    console.error("Address lookup failed:", error);
    return null;
  }
}

/**
 * What saving `address` does to the stored Approximate location. `undefined`
 * means the Address is not being saved; `stored` is null for a new Building.
 */
export async function approximateLocationPatch(
  address: string | null | undefined,
  stored: { address: string | null; approximate_location: string | null } | null,
  lookup: (address: string) => Promise<string | null> = lookupPoint,
): Promise<{ approximate_location?: string | null }> {
  if (address === undefined) return {};
  if (!address?.trim()) return { approximate_location: null };
  if (stored?.address === address && stored.approximate_location) return {};
  return { approximate_location: await lookup(address) };
}

type BackfillRow = {
  id: string;
  name: string;
  address: string | null;
  approximate_location: string | null;
};

/** Fills in missing Approximate locations; returns the Addresses not found. */
export async function backfill(
  rows: BackfillRow[],
  lookup: (address: string) => Promise<string | null>,
  save: (id: string, point: string) => Promise<void>,
): Promise<{ name: string; address: string }[]> {
  const missing: { name: string; address: string }[] = [];
  for (const row of rows) {
    if (row.approximate_location || !row.address?.trim()) continue;
    const point = await lookup(row.address);
    if (point) await save(row.id, point);
    else missing.push({ name: row.name, address: row.address });
  }
  return missing;
}
