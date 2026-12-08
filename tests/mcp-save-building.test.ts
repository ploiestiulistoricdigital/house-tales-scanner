// Saving through the MCP tools, with Supabase and Nominatim stubbed at fetch.
import { afterEach, expect, test } from "bun:test";
import createBuilding from "../src/lib/mcp/tools/create-building";
import updateBuilding from "../src/lib/mcp/tools/update-building";

process.env.SUPABASE_URL = "http://supabase.test";
process.env.SUPABASE_PUBLISHABLE_KEY = "test-key";
process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-key";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

let writes: Record<string, unknown>[] = [];
function stub({ nominatim }: { nominatim: () => Response }) {
  writes = [];
  const stored = { id: "b-1", name: "Casa", address: "Strada Veche", approximate_location: "3, 4" };
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    if (url.hostname === "nominatim.openstreetmap.org") return nominatim();
    if (url.hostname !== "supabase.test") throw new Error(`unexpected request to ${url.hostname}`);
    if (url.pathname.endsWith("/user_roles")) return Response.json([{ role: "admin" }]);
    if (init?.method === "POST" || init?.method === "PATCH") {
      writes.push(JSON.parse(String(init.body)));
      return Response.json({ ...stored, ...writes.at(-1) });
    }
    return Response.json(stored);
  }) as typeof fetch;
}

const ctx = { isAuthenticated: () => true, getToken: () => "t", getUserId: () => "u" } as never;
const found = () => Response.json([{ lat: "1", lon: "2", addresstype: "building" }]);
const down = () => new Response("down", { status: 503 });

test("create_building stores the point found for the Address", async () => {
  stub({ nominatim: found });
  const result = await createBuilding.handler(
    { slug: "casa", name: "Casa", address: "Strada A" } as never,
    ctx,
  );
  expect(result.isError).toBeUndefined();
  expect(writes[0].approximate_location).toBe("1, 2");
});

test("create_building still saves when the lookup fails", async () => {
  stub({ nominatim: down });
  const result = await createBuilding.handler(
    { slug: "casa", name: "Casa", address: "Strada A" } as never,
    ctx,
  );
  expect(result.isError).toBeUndefined();
  expect(writes[0].approximate_location).toBeNull();
});

test("update_building drops the old point when the new Address is not found", async () => {
  stub({ nominatim: down });
  const result = await updateBuilding.handler({ id: "b-1", address: "Strada Nouă" } as never, ctx);
  expect(result.isError).toBeUndefined();
  expect(writes[0]).toEqual({ address: "Strada Nouă", approximate_location: null });
});

test("update_building without an Address leaves the point alone", async () => {
  stub({ nominatim: found });
  await updateBuilding.handler({ id: "b-1", name: "Alt nume" } as never, ctx);
  expect(writes[0]).toEqual({ name: "Alt nume" });
});
