// The Building save module through its interface, with a fake store and a stub geocoder.
import { beforeEach, describe, expect, test } from "bun:test";
import {
  createBuilding,
  qrUrlFor,
  updateBuilding,
  type BuildingRow,
  type BuildingStore,
} from "../src/lib/building-save";

let rows: Map<string, BuildingRow>;
let writes: { op: string; id?: string; columns: Record<string, unknown> }[];
let relations: { tags?: string[]; architects?: string[] };
let failTags: string | null;
let failArchitects: string | null;

const blank: BuildingRow = {
  address: null,
  address_en: null,
  address_fr: null,
  approximate_location: null,
  cover_image_url: null,
  created_at: "",
  history: null,
  history_en: null,
  history_fr: null,
  id: "b-1",
  location: null,
  name: "Casa",
  name_en: null,
  name_fr: null,
  qr_code_url: null,
  short_description: null,
  short_description_en: null,
  short_description_fr: null,
  slug: "casa",
  updated_at: "",
  year_built: null,
};

const store: BuildingStore = {
  async insert(row) {
    writes.push({ op: "insert", columns: { ...row } });
    const building = { ...blank, ...row, id: "new-1" } as BuildingRow;
    rows.set(building.id, building);
    return building;
  },
  async update(id, columns) {
    writes.push({ op: "update", id, columns: { ...columns } });
    const stored = rows.get(id);
    if (!stored) throw new Error("not found");
    const building = { ...stored, ...columns } as BuildingRow;
    rows.set(id, building);
    return building;
  },
  async get(id) {
    const stored = rows.get(id);
    if (!stored) throw new Error("not found");
    return stored;
  },
  async storedAddress(id) {
    const stored = rows.get(id);
    return stored && { address: stored.address, approximate_location: stored.approximate_location };
  },
  async setTags(_id, ids) {
    if (failTags) throw new Error(failTags);
    relations.tags = ids;
  },
  async setArchitects(_id, ids) {
    if (failArchitects) throw new Error(failArchitects);
    relations.architects = ids;
  },
};

const found = async () => "1, 2";
const notFound = async () => null;

beforeEach(() => {
  rows = new Map([["b-1", { ...blank, address: "Strada Veche", approximate_location: "3, 4" }]]);
  writes = [];
  relations = {};
  failTags = null;
  failArchitects = null;
});

describe("createBuilding", () => {
  test("derives the QR url from the slug", async () => {
    const { building } = await createBuilding(
      { store, lookup: found },
      { slug: "casa-x", name: "Casa" },
    );
    expect(building.qr_code_url).toBe(qrUrlFor("casa-x"));
    expect(writes[0].columns.qr_code_url).toBe(qrUrlFor("casa-x"));
  });

  test("sanitizes all three history variants", async () => {
    await createBuilding(
      { store, lookup: found },
      {
        slug: "a",
        name: "A",
        history: "<p onclick=x>ro</p><script>bad()</script>",
        history_en: "<img src=x>en",
        history_fr: null,
      },
    );
    expect(writes[0].columns.history).toBe("<p>ro</p>");
    expect(writes[0].columns.history_en).toBe("en");
    expect(writes[0].columns.history_fr).toBeNull();
  });

  test("an empty Location is stored as null, not an empty string", async () => {
    await createBuilding({ store, lookup: found }, { slug: "a", name: "A", location: "" });
    expect(writes[0].columns.location).toBeNull();
  });

  test("a Location is stored in its normalized form", async () => {
    await createBuilding(
      { store, lookup: found },
      { slug: "a", name: "A", location: " 44.9416 ,26.0225 " },
    );
    expect(writes[0].columns.location).toBe("44.9416, 26.0225");
  });

  test("rejects a Location that is not coordinates", async () => {
    await expect(
      createBuilding({ store, lookup: found }, { slug: "a", name: "A", location: "nowhere" }),
    ).rejects.toThrow();
    expect(writes).toHaveLength(0);
  });

  test("an empty cover image is stored as null", async () => {
    await createBuilding({ store, lookup: found }, { slug: "a", name: "A", cover_image_url: "" });
    expect(writes[0].columns.cover_image_url).toBeNull();
  });

  test("stores the point found for the Address", async () => {
    await createBuilding({ store, lookup: found }, { slug: "a", name: "A", address: "Strada A" });
    expect(writes[0].columns.approximate_location).toBe("1, 2");
  });

  test("still saves when the lookup finds nothing", async () => {
    await createBuilding(
      { store, lookup: notFound },
      { slug: "a", name: "A", address: "Strada A" },
    );
    expect(writes[0].columns.approximate_location).toBeNull();
  });

  test("saves Tags and Architects, and reports no failure", async () => {
    const result = await createBuilding(
      { store, lookup: found },
      { slug: "a", name: "A", tagIds: ["t1"], architectIds: ["a1", "a2"] },
    );
    expect(relations).toEqual({ tags: ["t1"], architects: ["a1", "a2"] });
    expect(result.failed).toEqual({});
  });

  test("reports Tags that were not saved but keeps the Building", async () => {
    failTags = "tags down";
    const result = await createBuilding(
      { store, lookup: found },
      { slug: "a", name: "A", tagIds: ["t1"], architectIds: ["a1"] },
    );
    expect(result.building.id).toBe("new-1");
    expect(result.failed).toEqual({ tags: "tags down" });
    expect(relations.architects).toEqual(["a1"]);
  });

  test("reports Architects that were not saved", async () => {
    failArchitects = "architects down";
    const result = await createBuilding(
      { store, lookup: found },
      { slug: "a", name: "A", architectIds: ["a1"] },
    );
    expect(result.failed).toEqual({ architects: "architects down" });
  });
});

describe("updateBuilding", () => {
  test("leaves fields that were not given alone", async () => {
    await updateBuilding({ store, lookup: found }, "b-1", { name: "Alt nume" });
    expect(writes[0].columns).toEqual({ name: "Alt nume" });
  });

  test("a new slug refreshes the QR url", async () => {
    await updateBuilding({ store, lookup: found }, "b-1", { slug: "noua" });
    expect(writes[0].columns.qr_code_url).toBe(qrUrlFor("noua"));
  });

  test("an empty Location removes the stored one", async () => {
    rows.set("b-1", { ...rows.get("b-1")!, location: "5, 6" });
    const { building } = await updateBuilding({ store, lookup: found }, "b-1", { location: "" });
    expect(writes[0].columns).toEqual({ location: null });
    expect(building.location).toBeNull();
  });

  test("sanitizes history it is given", async () => {
    await updateBuilding({ store, lookup: found }, "b-1", {
      history_fr: "<b onmouseover=x>fr</b>",
    });
    expect(writes[0].columns.history_fr).toBe("<b>fr</b>");
  });

  test("an empty cover image removes it", async () => {
    await updateBuilding({ store, lookup: found }, "b-1", { cover_image_url: "" });
    expect(writes[0].columns).toEqual({ cover_image_url: null });
  });

  test("a new Address looks the point up again", async () => {
    await updateBuilding({ store, lookup: found }, "b-1", { address: "Strada Nouă" });
    expect(writes[0].columns).toEqual({ address: "Strada Nouă", approximate_location: "1, 2" });
  });

  test("drops the old point when the new Address is not found", async () => {
    await updateBuilding({ store, lookup: notFound }, "b-1", { address: "Strada Nouă" });
    expect(writes[0].columns).toEqual({ address: "Strada Nouă", approximate_location: null });
  });

  test("the same Address keeps the stored point without a lookup", async () => {
    let lookups = 0;
    const counting = async () => {
      lookups++;
      return "9, 9";
    };
    await updateBuilding({ store, lookup: counting }, "b-1", { address: "Strada Veche" });
    expect(lookups).toBe(0);
    expect(writes[0].columns).toEqual({ address: "Strada Veche" });
  });

  test("no Address given means no lookup and no stored-value read", async () => {
    let lookups = 0;
    await updateBuilding({ store, lookup: async () => (lookups++, "9, 9") }, "b-1", { name: "X" });
    expect(lookups).toBe(0);
    expect(writes[0].columns).toEqual({ name: "X" });
  });

  test("a call that only sets Tags writes no columns", async () => {
    const result = await updateBuilding({ store, lookup: found }, "b-1", { tagIds: ["t1"] });
    expect(writes).toHaveLength(0);
    expect(relations.tags).toEqual(["t1"]);
    expect(result.building.id).toBe("b-1");
  });

  test("an empty Tag list removes every Tag", async () => {
    await updateBuilding({ store, lookup: found }, "b-1", { tagIds: [] });
    expect(relations.tags).toEqual([]);
  });

  test("a Building that does not exist is an error", async () => {
    await expect(
      updateBuilding({ store, lookup: found }, "nope", { tagIds: ["t1"] }),
    ).rejects.toThrow();
  });

  test("reports Tags and Architects that were not saved", async () => {
    failTags = "tags down";
    failArchitects = "architects down";
    const result = await updateBuilding({ store, lookup: found }, "b-1", {
      name: "X",
      tagIds: ["t"],
      architectIds: ["a"],
    });
    expect(result.building.name).toBe("X");
    expect(result.failed).toEqual({ tags: "tags down", architects: "architects down" });
  });
});
