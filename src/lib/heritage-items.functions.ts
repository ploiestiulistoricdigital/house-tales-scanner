import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireAdmin } from "@/lib/require-admin";
import { imageUrl, imageUrlOrEmpty } from "@/lib/image-url";
import { RICH_FIELDS } from "@/lib/rich-fields";
import { sanitizeRichFields } from "@/lib/rich-text";
import type { Database } from "@/integrations/supabase/types";

const HERITAGE_CATEGORIES = [
  "locuri_disparute",
  "oameni_povesti",
  "documente_arhiva",
  "poveste_din_oras",
] as const;

const heritageItemInput = z.object({
  category: z.enum(HERITAGE_CATEGORIES),
  slug: z.string().min(1).max(120).regex(/^[a-z0-9-]+$/, "lowercase letters, numbers, hyphens only"),
  title: z.string().min(1).max(200),
  title_en: z.string().max(200).optional().nullable(),
  title_fr: z.string().max(200).optional().nullable(),
  description: z.string().max(50000).optional().nullable(),
  description_en: z.string().max(50000).optional().nullable(),
  description_fr: z.string().max(50000).optional().nullable(),
  image_url: imageUrlOrEmpty.optional().nullable(),
  sort_order: z.number().int().min(0).max(9999).default(0),
  images: z.array(imageUrl).max(50).optional(),
});

async function replaceItemImages(
  supabaseAdmin: SupabaseClient<Database>,
  itemId: string,
  images: string[] | undefined,
) {
  if (images === undefined) return;
  const { error: delError } = await supabaseAdmin.from("heritage_item_images").delete().eq("heritage_item_id", itemId);
  if (delError) throw new Error(delError.message);
  if (images.length === 0) return;
  const { error } = await supabaseAdmin
    .from("heritage_item_images")
    .insert(images.map((image_url, sort_order) => ({ heritage_item_id: itemId, image_url, sort_order })));
  if (error) throw new Error(error.message);
}


export const createHeritageItem = createServerFn({ method: "POST" })
  .middleware([requireAdmin({ entity: "heritage" })])
  .inputValidator((d: z.infer<typeof heritageItemInput>) => heritageItemInput.parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { images, ...rest } = data;
    const payload = { ...sanitizeRichFields(rest, RICH_FIELDS.heritage_item), image_url: rest.image_url || null };
    const { data: row, error } = await supabaseAdmin
      .from("heritage_items")
      .insert(payload)
      .select()
      .single();
    if (error) throw new Error(error.message);
    await replaceItemImages(supabaseAdmin, row.id, images);
    return row;
  });

export const updateHeritageItem = createServerFn({ method: "POST" })
  .middleware([requireAdmin({ entity: "heritage" })])
  .inputValidator((d: z.infer<typeof heritageItemInput> & { id: string }) =>
    z.object({ id: z.string().uuid() }).merge(heritageItemInput).parse(d),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { id, images, ...rest } = data;
    const payload = { ...sanitizeRichFields(rest, RICH_FIELDS.heritage_item), image_url: rest.image_url || null };
    const { data: row, error } = await supabaseAdmin
      .from("heritage_items")
      .update(payload)
      .eq("id", id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    await replaceItemImages(supabaseAdmin, id, images);
    return row;
  });

export const reorderHeritageItems = createServerFn({ method: "POST" })
  .middleware([requireAdmin({ entity: "heritage" })])
  .inputValidator((d: { ids: string[] }) =>
    z.object({ ids: z.array(z.string().uuid()).min(1).max(200) }).parse(d),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const results = await Promise.all(
      data.ids.map((id, index) =>
        supabaseAdmin.from("heritage_items").update({ sort_order: index }).eq("id", id),
      ),
    );
    const failed = results.find((r) => r.error);
    if (failed?.error) throw new Error(failed.error.message);
    return { ok: true };
  });

export const deleteHeritageItem = createServerFn({ method: "POST" })
  .middleware([requireAdmin({ entity: "heritage" })])
  .inputValidator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("heritage_items").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
