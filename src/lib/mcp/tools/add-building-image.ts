import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { authorizeAdmin, isToolFailure } from "../admin";
import { appendPosition } from "../../building-images";
import { imageUrl } from "../../image-url";

export default defineTool({
  name: "add_building_image",
  title: "Adaugă imagine în galerie",
  description: "Adaugă o imagine (URL) în galeria unei clădiri. Necesită rol admin.",
  inputSchema: {
    building_id: z.string().uuid(),
    url: imageUrl,
    caption: z.string().max(300).optional(),
    position: z.number().int().min(0).max(9999).optional(),
  },
  annotations: { readOnlyHint: false, destructiveHint: false },
  handler: async (input, ctx) => {
    const auth = await authorizeAdmin(ctx);
    if (isToolFailure(auth)) return auth;

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    let sort_order = input.position;
    if (sort_order === undefined) {
      try {
        sort_order = await appendPosition(supabaseAdmin, input.building_id);
      } catch (error) {
        return { content: [{ type: "text", text: error instanceof Error ? error.message : String(error) }], isError: true };
      }
    }
    const { data, error } = await supabaseAdmin
      .from("building_images")
      .insert({
        building_id: input.building_id,
        image_url: input.url,
        caption: input.caption,
        sort_order,
      })
      .select()
      .single();
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: `Imagine adăugată (id: ${data.id}).` }],
      structuredContent: { image: data },
    };
  },
});
