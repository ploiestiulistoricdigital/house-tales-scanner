import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireAdmin } from "@/lib/require-admin";
import { imageUrl } from "@/lib/image-url";

const antitezaPairInput = z.object({
  before_image_url: imageUrl,
  after_image_url: imageUrl,
  before_caption: z.string().max(300).optional().nullable(),
  before_caption_en: z.string().max(300).optional().nullable(),
  before_caption_fr: z.string().max(300).optional().nullable(),
  after_caption: z.string().max(300).optional().nullable(),
  after_caption_en: z.string().max(300).optional().nullable(),
  after_caption_fr: z.string().max(300).optional().nullable(),
  sort_order: z.number().int().min(0).max(9999).default(0),
});


export const createAntitezaPair = createServerFn({ method: "POST" })
  .middleware([requireAdmin({ entity: "antiteza" })])
  .inputValidator((d: z.infer<typeof antitezaPairInput>) => antitezaPairInput.parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin
      .from("antiteza_pairs")
      .insert(data)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return row;
  });

export const updateAntitezaPair = createServerFn({ method: "POST" })
  .middleware([requireAdmin({ entity: "antiteza" })])
  .inputValidator((d: z.infer<typeof antitezaPairInput> & { id: string }) =>
    z.object({ id: z.string().uuid() }).merge(antitezaPairInput).parse(d),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { id, ...rest } = data;
    const { data: row, error } = await supabaseAdmin
      .from("antiteza_pairs")
      .update(rest)
      .eq("id", id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return row;
  });

export const deleteAntitezaPair = createServerFn({ method: "POST" })
  .middleware([requireAdmin({ entity: "antiteza" })])
  .inputValidator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("antiteza_pairs").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
