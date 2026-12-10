import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isAdmin } from "@/lib/admin-access";
import { requireAdmin } from "@/lib/require-admin";
import { appendPosition } from "@/lib/building-images";
import { imageUrl, imageUrlOrEmpty } from "@/lib/image-url";
import { LOCATION_ERROR, normalizeLocation } from "@/lib/location";
import {
  createBuilding as saveNewBuilding,
  supabaseBuildingStore,
  updateBuilding as saveBuildingChanges,
} from "@/lib/building-save";

const buildingInput = z.object({
  slug: z.string().min(1).max(120).regex(/^[a-z0-9-]+$/, "lowercase letters, numbers, hyphens only"),
  name: z.string().min(1).max(200),
  name_en: z.string().max(200).optional().nullable(),
  name_fr: z.string().max(200).optional().nullable(),
  address: z.string().max(300).optional().nullable(),
  address_en: z.string().max(300).optional().nullable(),
  address_fr: z.string().max(300).optional().nullable(),
  // Omitted leaves the location as it is; an empty string removes it.
  location: z
    .string()
    .max(60)
    .refine((v) => normalizeLocation(v) !== undefined, LOCATION_ERROR)
    .transform((v) => normalizeLocation(v) ?? null)
    .optional()
    .nullable(),
  year_built: z.string().max(50).optional().nullable(),
  short_description: z.string().max(500).optional().nullable(),
  short_description_en: z.string().max(500).optional().nullable(),
  short_description_fr: z.string().max(500).optional().nullable(),
  history: z.string().max(50000).optional().nullable(),
  history_en: z.string().max(50000).optional().nullable(),
  history_fr: z.string().max(50000).optional().nullable(),
  cover_image_url: imageUrlOrEmpty.optional().nullable(),
  // Omitted leaves the tags as they are; an empty list removes them all.
  tag_ids: z.array(z.string().uuid()).max(100).optional(),
  // Same for the architects.
  architect_ids: z.array(z.string().uuid()).max(50).optional(),
});



// The admin form treats a Building whose Tags or Architects did not save as a failed save.
function throwIfRelationsFailed(failed: { tags?: string; architects?: string }) {
  const message = [failed.tags, failed.architects].filter(Boolean).join("; ");
  if (message) throw new Error(message);
}

export const createBuilding = createServerFn({ method: "POST" })
  .middleware([requireAdmin({ entity: "buildings" })])
  .inputValidator((d: z.infer<typeof buildingInput>) => buildingInput.parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { tag_ids, architect_ids, ...fields } = data;
    const { building, failed } = await saveNewBuilding(
      { store: supabaseBuildingStore(supabaseAdmin) },
      { ...fields, tagIds: tag_ids, architectIds: architect_ids },
    );
    throwIfRelationsFailed(failed);
    return building;
  });

export const updateBuilding = createServerFn({ method: "POST" })
  .middleware([requireAdmin({ entity: "buildings" })])
  .inputValidator((d: z.infer<typeof buildingInput> & { id: string }) =>
    z.object({ id: z.string().uuid() }).merge(buildingInput).parse(d),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { id, tag_ids, architect_ids, ...rest } = data;
    const { building, failed } = await saveBuildingChanges(
      { store: supabaseBuildingStore(supabaseAdmin) },
      id,
      { ...rest, tagIds: tag_ids, architectIds: architect_ids },
    );
    throwIfRelationsFailed(failed);
    return building;
  });

export const deleteBuilding = createServerFn({ method: "POST" })
  .middleware([requireAdmin({ entity: "buildings" })])
  .inputValidator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("buildings").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

const imageInput = z.object({
  building_id: z.string().uuid(),
  image_url: imageUrl,
  caption: z.string().max(300).optional().nullable(),
  caption_en: z.string().max(300).optional().nullable(),
  caption_fr: z.string().max(300).optional().nullable(),
  // Omitted puts the image last.
  sort_order: z.number().int().min(0).max(9999).optional(),
});

export const addBuildingImage = createServerFn({ method: "POST" })
  .middleware([requireAdmin({ entity: "buildings" })])
  .inputValidator((d: z.infer<typeof imageInput>) => imageInput.parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const sort_order = data.sort_order ?? (await appendPosition(supabaseAdmin, data.building_id));
    const { data: row, error } = await supabaseAdmin
      .from("building_images")
      .insert({ ...data, sort_order })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return row;
  });

const imageUpdateInput = z.object({
  id: z.string().uuid(),
  caption: z.string().max(300).optional().nullable(),
  caption_en: z.string().max(300).optional().nullable(),
  caption_fr: z.string().max(300).optional().nullable(),
});

export const updateBuildingImage = createServerFn({ method: "POST" })
  .middleware([requireAdmin({ entity: "buildings" })])
  .inputValidator((d: z.infer<typeof imageUpdateInput>) => imageUpdateInput.parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { id, ...rest } = data;
    const { data: row, error } = await supabaseAdmin
      .from("building_images")
      .update(rest)
      .eq("id", id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return row;
  });

export const deleteBuildingImage = createServerFn({ method: "POST" })
  .middleware([requireAdmin({ entity: "buildings" })])
  .inputValidator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("building_images").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });


export const checkIsAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => ({ isAdmin: await isAdmin(context.supabase, context.userId) }));
