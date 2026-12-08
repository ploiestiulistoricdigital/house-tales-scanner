import { afterEach, describe, expect, test } from "bun:test";
import { approximateLocationPatch, backfill, lookupPoint, streetQuery } from "../src/lib/geocode";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

let requests: { url: URL; userAgent: string | null; at: number }[] = [];
function stubNominatim(respond: () => Response) {
  requests = [];
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    requests.push({
      url: new URL(input instanceof Request ? input.url : input),
      userAgent: new Headers(init?.headers).get("user-agent"),
      at: Date.now(),
    });
    return respond();
  }) as typeof fetch;
}
const hits =
  (...rows: unknown[]) =>
  () =>
    new Response(JSON.stringify(rows));
const house = { lat: "44.9399463", lon: "26.0268408", addresstype: "building" };

describe("streetQuery", () => {
  test("puts the house number first and drops the city", () => {
    expect(streetQuery("Strada Toma Caragiu nr. 10, Ploiești")).toBe("10 Strada Toma Caragiu");
    expect(streetQuery("Strada Toma Caragiu 10")).toBe("10 Strada Toma Caragiu");
    expect(streetQuery("Strada Toma Caragiu, nr.10A, 100042 Ploiesti, Prahova, România")).toBe(
      "10A Strada Toma Caragiu",
    );
  });

  test("expands the usual abbreviations", () => {
    expect(streetQuery("Str. Democrației nr 3")).toBe("3 Strada Democrației");
    expect(streetQuery("Bd. Republicii 1")).toBe("1 Bulevardul Republicii");
    expect(streetQuery("B-dul Independenței")).toBe("Bulevardul Independenței");
  });

  test("keeps numbers that belong to the street name", () => {
    expect(streetQuery("Strada 1 Decembrie 1918")).toBe("Strada 1 Decembrie 1918");
  });

  test("picks the street out of a longer description", () => {
    expect(streetQuery("Hotel Central, Str. Democrației nr. 2")).toBe("2 Strada Democrației");
  });

  test("an Address with nothing but the city gives no query", () => {
    expect(streetQuery("Ploiești")).toBeNull();
    expect(streetQuery("  ")).toBeNull();
    expect(streetQuery(null)).toBeNull();
  });
});

describe("lookupPoint", () => {
  test("asks for the street in Ploiești and returns the point", async () => {
    stubNominatim(hits(house));
    expect(await lookupPoint("Str. Toma Caragiu nr. 10")).toBe("44.9399463, 26.0268408");
    expect(requests[0].url.searchParams.get("street")).toBe("10 Strada Toma Caragiu");
    expect(requests[0].url.searchParams.get("city")).toBe("Ploiești");
    expect(requests[0].userAgent).toContain("ploiestiulistoricdigital");
  });

  test("returns null when nothing usable comes back", async () => {
    for (const respond of [
      hits(),
      hits({ ...house, addresstype: "city" }),
      () => new Response("busy", { status: 429 }),
      () => {
        throw new Error("offline");
      },
    ]) {
      stubNominatim(respond);
      expect(await lookupPoint("Strada Inexistentă")).toBeNull();
    }
  }, 20000);

  test("makes at most one request per second", async () => {
    stubNominatim(hits(house));
    await Promise.all([lookupPoint("Strada A"), lookupPoint("Strada B")]);
    expect(requests[1].at - requests[0].at).toBeGreaterThanOrEqual(990);
  });

  test("does not ask when there is no street", async () => {
    stubNominatim(hits(house));
    expect(await lookupPoint("Ploiești")).toBeNull();
    expect(requests).toHaveLength(0);
  });
});

describe("approximateLocationPatch", () => {
  const found = async () => "1, 2";
  const missed = async () => null;
  const stored = { address: "Strada A", approximate_location: "3, 4" };

  test("looks up a new or changed Address", async () => {
    expect(await approximateLocationPatch("Strada A", null, found)).toEqual({
      approximate_location: "1, 2",
    });
    expect(await approximateLocationPatch("Strada B", stored, found)).toEqual({
      approximate_location: "1, 2",
    });
  });

  test("never keeps the point of a previous Address", async () => {
    expect(await approximateLocationPatch("Strada B", stored, missed)).toEqual({
      approximate_location: null,
    });
    expect(await approximateLocationPatch("", stored, found)).toEqual({
      approximate_location: null,
    });
    expect(await approximateLocationPatch(null, stored, found)).toEqual({
      approximate_location: null,
    });
  });

  test("leaves the point alone when the Address stays the same or is not being saved", async () => {
    expect(await approximateLocationPatch("Strada A", stored, missed)).toEqual({});
    expect(await approximateLocationPatch(undefined, stored, found)).toEqual({});
  });

  test("tries again for an unchanged Address that was never found", async () => {
    const never = { address: "Strada A", approximate_location: null };
    expect(await approximateLocationPatch("Strada A", never, found)).toEqual({
      approximate_location: "1, 2",
    });
  });
});

describe("backfill", () => {
  test("fills what it can and reports the Addresses not found", async () => {
    const saved: [string, string][] = [];
    const missing = await backfill(
      [
        { id: "1", name: "A", address: "Strada A", approximate_location: null },
        { id: "2", name: "B", address: "Strada B", approximate_location: null },
        { id: "3", name: "C", address: "Strada C", approximate_location: "3, 4" },
        { id: "4", name: "D", address: null, approximate_location: null },
      ],
      async (address) => (address === "Strada A" ? "1, 2" : null),
      async (id, point) => void saved.push([id, point]),
    );
    expect(saved).toEqual([["1", "1, 2"]]);
    expect(missing).toEqual([{ name: "B", address: "Strada B" }]);
  });
});
