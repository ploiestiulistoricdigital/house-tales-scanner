// The one place a Building is written: the server functions and the MCP tools
// both save through here, so the rules below hold on every path. It imports
// nothing server-only; callers hand in a store built from the service-role
// client (see `supabaseBuildingStore`) and, in tests, a fake one.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../integrations/supabase/types";
import { approximateLocationPatch, lookupPoint } from "./geocode";
import { LOCATION_ERROR, normalizeLocation } from "./location";
import { sanitizeRichText } from "./rich-text";
import { PUBLIC_SITE_URL } from "./site-url";

type BuildingInsert = Database["public"]["Tables"]["buildings"]["Insert"];
export type BuildingRow = Database["public"]["Tables"]["buildings"]["Row"];

// What a caller may set. The QR url, the Approximate location and the row's
// bookkeeping columns are worked out here, never passed in.
type Managed =
  | "id"
  | "created_at"
  | "updated_at"
  | "qr_code_url"
  | "approximate_location"
  | "location";
export type BuildingFields = Omit<BuildingInsert, Managed> & {
  /** "latitude, longitude"; an empty string or null removes the Location. */
  location?: string | null;
};

type Relations = {
  /** Omitted leaves the Tags as they are; an empty list removes them all. */
  tagIds?: string[];
  /** Same for the Architects. */
  architectIds?: string[];
};

export type BuildingCreate = BuildingFields & Relations;
/** In an update `undefined` leaves a field alone and null or "" clears it. */
export type BuildingPatch = Partial<BuildingFields> & Relations;

export type BuildingSaveResult = {
  building: BuildingRow;
  /** Set when the Building itself was saved but its Tags or Architects were not. */
  failed: { tags?: string; architects?: string };
};

/** The seam: where a Building and its relations are read and written. */
export interface BuildingStore {
  insert(row: BuildingInsert): Promise<BuildingRow>;
  update(id: string, columns: Partial<BuildingInsert>): Promise<BuildingRow>;
  get(id: string): Promise<BuildingRow>;
  storedAddress(
    id: string,
  ): Promise<{ address: string | null; approximate_location: string | null } | null>;
  setTags(id: string, tagIds: string[]): Promise<void>;
  setArchitects(id: string, architectIds: string[]): Promise<void>;
}

export type BuildingSaveDeps = {
  store: BuildingStore;
  /** Defaults to Nominatim. */
  lookup?: (address: string) => Promise<string | null>;
};

export function qrUrlFor(slug: string) {
  return `https://api.qrserver.com/v1/create-qr-code/?size=600x600&margin=20&format=png&data=${encodeURIComponent(
    `${PUBLIC_SITE_URL}/b/${slug}`,
  )}`;
}

const HISTORY = ["history", "history_en", "history_fr"] as const;

/** The columns to write for the fields given, with the rules applied. */
function columnsFor(fields: Partial<BuildingFields>): Partial<BuildingInsert> {
  const columns: Partial<BuildingInsert> = {};
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined) (columns as Record<string, unknown>)[key] = value;
  }
  for (const key of HISTORY) {
    const html = columns[key];
    if (html != null) columns[key] = sanitizeRichText(html);
  }
  if ("cover_image_url" in columns) columns.cover_image_url = columns.cover_image_url || null;
  if (fields.location !== undefined) {
    const location = fields.location === null ? null : normalizeLocation(fields.location);
    if (location === undefined) throw new Error(LOCATION_ERROR);
    columns.location = location;
  }
  if (fields.slug !== undefined) columns.qr_code_url = qrUrlFor(fields.slug);
  return columns;
}

async function saveRelations(store: BuildingStore, id: string, relations: Relations) {
  const failed: BuildingSaveResult["failed"] = {};
  if (relations.tagIds) {
    try {
      await store.setTags(id, relations.tagIds);
    } catch (error) {
      failed.tags = error instanceof Error ? error.message : String(error);
    }
  }
  if (relations.architectIds) {
    try {
      await store.setArchitects(id, relations.architectIds);
    } catch (error) {
      failed.architects = error instanceof Error ? error.message : String(error);
    }
  }
  return failed;
}

/** Throws if the Building itself cannot be saved. */
export async function createBuilding(
  { store, lookup = lookupPoint }: BuildingSaveDeps,
  input: BuildingCreate,
): Promise<BuildingSaveResult> {
  const { tagIds, architectIds, ...fields } = input;
  const row = {
    cover_image_url: null,
    ...columnsFor(fields),
    ...(await approximateLocationPatch(fields.address, null, lookup)),
  } as BuildingInsert;
  const building = await store.insert(row);
  return { building, failed: await saveRelations(store, building.id, { tagIds, architectIds }) };
}

/** Throws if the Building does not exist or cannot be saved. */
export async function updateBuilding(
  { store, lookup = lookupPoint }: BuildingSaveDeps,
  id: string,
  patch: BuildingPatch,
): Promise<BuildingSaveResult> {
  const { tagIds, architectIds, ...fields } = patch;
  const columns = columnsFor(fields);
  if (fields.address !== undefined) {
    Object.assign(
      columns,
      await approximateLocationPatch(fields.address, await store.storedAddress(id), lookup),
    );
  }
  // A call that only changes Tags or Architects has no column to write; it
  // still has to find the Building.
  const building = Object.keys(columns).length
    ? await store.update(id, columns)
    : await store.get(id);
  return { building, failed: await saveRelations(store, id, { tagIds, architectIds }) };
}

/** The store over a Supabase client that can write Buildings (the service-role client). */
export function supabaseBuildingStore(client: SupabaseClient<Database>): BuildingStore {
  const fail = (error: { message: string }): never => {
    throw new Error(error.message);
  };
  return {
    async insert(row) {
      const { data, error } = await client.from("buildings").insert(row).select().single();
      return error ? fail(error) : data;
    },
    async update(id, columns) {
      const { data, error } = await client
        .from("buildings")
        .update(columns)
        .eq("id", id)
        .select()
        .single();
      return error ? fail(error) : data;
    },
    async get(id) {
      const { data, error } = await client.from("buildings").select().eq("id", id).single();
      return error ? fail(error) : data;
    },
    async storedAddress(id) {
      const { data } = await client
        .from("buildings")
        .select("address, approximate_location")
        .eq("id", id)
        .maybeSingle();
      return data;
    },
    async setTags(id, tagIds) {
      const { error } = await client.rpc("set_building_tags", {
        p_building_id: id,
        p_tag_ids: tagIds,
      });
      if (error) fail(error);
    },
    async setArchitects(id, architectIds) {
      const { error } = await client.rpc("set_building_architects", {
        p_building_id: id,
        p_architect_ids: architectIds,
      });
      if (error) fail(error);
    },
  };
}
