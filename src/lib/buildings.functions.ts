import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { PUBLIC_SITE_URL } from "@/lib/site-url";
import { assertRateLimit } from "@/lib/rate-limit";
import { LOCATION_ERROR, normalizeLocation } from "@/lib/location";
import { approximateLocationPatch } from "@/lib/geocode";
import type { Database } from "@/integrations/supabase/types";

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
  cover_image_url: z.string().url().max(2000).optional().nullable().or(z.literal("")),
  // Omitted leaves the tags as they are; an empty list removes them all.
  tag_ids: z.array(z.string().uuid()).max(100).optional(),
  // Same for the architects.
  architect_ids: z.array(z.string().uuid()).max(50).optional(),
});

function sanitizeHistory<T extends { history?: string | null; history_en?: string | null; history_fr?: string | null }>(
  data: T,
  sanitize: (html: string) => string,
): T {
  return {
    ...data,
    history: data.history != null ? sanitize(data.history) : data.history,
    history_en: data.history_en != null ? sanitize(data.history_en) : data.history_en,
    history_fr: data.history_fr != null ? sanitize(data.history_fr) : data.history_fr,
  };
}

async function assertAdmin(ctx: { supabase: SupabaseClient<Database>; userId: string }) {
  const { data, error } = await ctx.supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", ctx.userId)
    .eq("role", "admin")
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Forbidden: admin role required");
}


async function setBuildingTags(buildingId: string, tagIds: string[] | undefined) {
  if (!tagIds) return;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.rpc("set_building_tags", { p_building_id: buildingId, p_tag_ids: tagIds });
  if (error) throw new Error(error.message);
}

async function setBuildingArchitects(buildingId: string, architectIds: string[] | undefined) {
  if (!architectIds) return;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.rpc("set_building_architects", {
    p_building_id: buildingId,
    p_architect_ids: architectIds,
  });
  if (error) throw new Error(error.message);
}

function qrUrlFor(slug: string) {
  return `https://api.qrserver.com/v1/create-qr-code/?size=600x600&margin=20&format=png&data=${encodeURIComponent(
    `${PUBLIC_SITE_URL}/b/${slug}`,
  )}`;
}

export const createBuilding = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: z.infer<typeof buildingInput>) => buildingInput.parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    await assertRateLimit(context.userId, "buildings:mutate", 60, 300);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { sanitizeRichText } = await import("@/lib/rich-text");
    const { tag_ids, architect_ids, ...fields } = data;
    const payload = {
      ...sanitizeHistory(fields, sanitizeRichText),
      cover_image_url: fields.cover_image_url || null,
      qr_code_url: qrUrlFor(fields.slug),
      ...(await approximateLocationPatch(fields.address, null)),
    };
    const { data: row, error } = await supabaseAdmin
      .from("buildings")
      .insert(payload)
      .select()
      .single();
    if (error) throw new Error(error.message);
    await setBuildingTags(row.id, tag_ids);
    await setBuildingArchitects(row.id, architect_ids);
    return row;
  });

export const updateBuilding = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: z.infer<typeof buildingInput> & { id: string }) =>
    z.object({ id: z.string().uuid() }).merge(buildingInput).parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    await assertRateLimit(context.userId, "buildings:mutate", 60, 300);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { sanitizeRichText } = await import("@/lib/rich-text");
    const { id, tag_ids, architect_ids, ...rest } = data;
    const { data: stored } = await supabaseAdmin
      .from("buildings")
      .select("address, approximate_location")
      .eq("id", id)
      .maybeSingle();
    const payload = {
      ...sanitizeHistory(rest, sanitizeRichText),
      cover_image_url: rest.cover_image_url || null,
      qr_code_url: qrUrlFor(rest.slug),
      ...(await approximateLocationPatch(rest.address, stored)),
    };
    const { data: row, error } = await supabaseAdmin
      .from("buildings")
      .update(payload)
      .eq("id", id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    await setBuildingTags(id, tag_ids);
    await setBuildingArchitects(id, architect_ids);
    return row;
  });

export const deleteBuilding = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    await assertRateLimit(context.userId, "buildings:mutate", 60, 300);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("buildings").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

const imageInput = z.object({
  building_id: z.string().uuid(),
  image_url: z.string().url().max(2000),
  caption: z.string().max(300).optional().nullable(),
  caption_en: z.string().max(300).optional().nullable(),
  caption_fr: z.string().max(300).optional().nullable(),
  sort_order: z.number().int().min(0).max(9999).default(0),
});

export const addBuildingImage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: z.infer<typeof imageInput>) => imageInput.parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    await assertRateLimit(context.userId, "buildings:mutate", 60, 300);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin
      .from("building_images")
      .insert(data)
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
  .middleware([requireSupabaseAuth])
  .inputValidator((d: z.infer<typeof imageUpdateInput>) => imageUpdateInput.parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    await assertRateLimit(context.userId, "buildings:mutate", 60, 300);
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
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    await assertRateLimit(context.userId, "buildings:mutate", 60, 300);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("building_images").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });


export const checkIsAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId)
      .eq("role", "admin")
      .maybeSingle();
    if (error) throw new Error(error.message);
    return { isAdmin: Boolean(data) };
  });
