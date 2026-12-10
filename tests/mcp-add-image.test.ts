// add_building_image through its handler, with Supabase stubbed at fetch.
import { afterEach, expect, test } from "bun:test";
import { z } from "zod";
import addBuildingImage from "../src/lib/mcp/tools/add-building-image";

process.env.SUPABASE_URL = "http://supabase.test";
process.env.SUPABASE_PUBLISHABLE_KEY = "test-key";
process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-key";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

const BUILDING = "6b1d3a52-0f0e-4a3c-9a52-1d1f6f1a2b3c";
let inserted: Record<string, unknown>[] = [];
function stub(existingOrders: number[]) {
  inserted = [];
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    if (url.hostname !== "supabase.test") throw new Error(`unexpected request to ${url.hostname}`);
    if (url.pathname.endsWith("/user_roles")) return Response.json([{ role: "admin" }]);
    if (init?.method === "POST") {
      inserted.push(JSON.parse(String(init.body)));
      return Response.json({ id: "i-1", ...inserted.at(-1) });
    }
    return Response.json(existingOrders.map((sort_order) => ({ sort_order })));
  }) as typeof fetch;
}

const ctx = { isAuthenticated: () => true, getToken: () => "t", getUserId: () => "u" } as never;
const input = (extra: object = {}) => ({ building_id: BUILDING, url: "https://x.test/a.jpg", ...extra }) as never;

test("without a position the image goes after the last one", async () => {
  stub([0, 1, 4]);
  const result = await addBuildingImage.handler(input(), ctx);
  expect(result.isError).toBeUndefined();
  expect(inserted[0].sort_order).toBe(5);
});

test("the first image of a Building gets 0", async () => {
  stub([]);
  await addBuildingImage.handler(input(), ctx);
  expect(inserted[0].sort_order).toBe(0);
});

test("an explicit position wins", async () => {
  stub([0, 1, 4]);
  await addBuildingImage.handler(input({ position: 2 }), ctx);
  expect(inserted[0].sort_order).toBe(2);
});

test("the url must be http or https", () => {
  const schema = z.object(addBuildingImage.inputSchema as z.ZodRawShape);
  expect(schema.safeParse({ building_id: BUILDING, url: "https://x.test/a.jpg" }).success).toBe(true);
  expect(schema.safeParse({ building_id: BUILDING, url: "javascript:alert(1)" }).success).toBe(false);
  expect(schema.safeParse({ building_id: BUILDING, url: "ftp://x.test/a.jpg" }).success).toBe(false);
});
