// Run with: bun test tests/mcp-get-building.test.ts
import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import getBuilding from "../src/lib/mcp/tools/get-building.ts";

process.env.SUPABASE_URL = "http://supabase.test";
process.env.SUPABASE_PUBLISHABLE_KEY = "test-key";

// Columns of public.building_images, as created by the migrations.
const IMAGE_COLUMNS = [
  "id",
  "building_id",
  "image_url",
  "caption",
  "caption_en",
  "caption_fr",
  "sort_order",
  "created_at",
];

const image = {
  id: "img-1",
  image_url: "https://example.test/a.jpg",
  caption: "Fațada",
  caption_en: "Facade",
  caption_fr: null,
  sort_order: 0,
};

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

/** Stands in for PostgREST, which rejects a query naming a column that does not exist. */
function stubSupabase({ imagesFail = false } = {}) {
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = new URL(input instanceof Request ? input.url : input);
    if (url.pathname.endsWith("/buildings")) {
      return json([{ id: "b-1", slug: "casa", name: "Casa", building_tags: [] }]);
    }
    if (imagesFail) return json({ message: "images unavailable" }, 500);
    const columns = url.searchParams.get("select")!.split(",");
    const order = url.searchParams.get("order")?.split(".")[0];
    const unknown = [...columns, order].find((c) => c && !IMAGE_COLUMNS.includes(c));
    if (unknown) return json({ code: "42703", message: `column ${unknown} does not exist` }, 400);
    return json([image]);
  }) as typeof fetch;
}

const call = () =>
  getBuilding.handler({ slug: "casa" }, { getToken: () => "token" } as never) as Promise<any>;

test("get_building returns the building's gallery images", async () => {
  stubSupabase();
  const result = await call();
  assert.deepEqual(result.structuredContent.images, [image]);
});

test("get_building reports an error instead of an empty gallery", async () => {
  stubSupabase({ imagesFail: true });
  const result = await call();
  assert.equal(result.isError, true);
  assert.match(result.content[0].text, /images unavailable/);
});
