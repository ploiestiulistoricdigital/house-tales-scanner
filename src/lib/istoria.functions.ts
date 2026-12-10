import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireAdmin } from "@/lib/require-admin";
import { imageUrl } from "@/lib/image-url";
import { RICH_FIELDS } from "@/lib/rich-fields";
import { sanitizeRichFields } from "@/lib/rich-text";

const istoriaContentInput = z.object({
  title: z.string().trim().max(200).default(""),
  title_en: z.string().trim().max(200).optional().nullable(),
  title_fr: z.string().trim().max(200).optional().nullable(),
  description: z.string().max(200000).default(""),
  description_en: z.string().max(200000).optional().nullable(),
  description_fr: z.string().max(200000).optional().nullable(),
  images: z.array(imageUrl).max(50).default([]),
});


export const updateIstoriaContent = createServerFn({ method: "POST" })
  .middleware([requireAdmin({ entity: "istoria" })])
  .inputValidator((d: z.input<typeof istoriaContentInput>) => istoriaContentInput.parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { images, ...rest } = data;
    const payload = sanitizeRichFields(rest, RICH_FIELDS.istoria);
    const { data: row, error } = await supabaseAdmin
      .from("istoria_content")
      .update(payload)
      .eq("id", 1)
      .select()
      .single();
    if (error) throw new Error(error.message);

    const { error: delError } = await supabaseAdmin
      .from("istoria_content_images")
      .delete()
      .gte("sort_order", 0);
    if (delError) throw new Error(delError.message);
    if (images.length > 0) {
      const { error: insError } = await supabaseAdmin
        .from("istoria_content_images")
        .insert(images.map((image_url, sort_order) => ({ image_url, sort_order })));
      if (insError) throw new Error(insError.message);
    }
    return row;
  });
