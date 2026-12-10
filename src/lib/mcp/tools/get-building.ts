import { createClient } from "@supabase/supabase-js";
import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { embeddedArchitectNames } from "./architect-helpers";
import { embeddedTagNames } from "./tag-helpers";

export default defineTool({
  name: "get_building",
  title: "Detalii clădire",
  description: "Returnează detalii complete despre o clădire (după slug) inclusiv galeria de imagini și etichetele.",
  inputSchema: {
    slug: z.string().min(1).describe("Slug-ul clădirii, ex: 'casa-batllo'."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ slug }, ctx) => {
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_PUBLISHABLE_KEY!,
      {
        global: { headers: { Authorization: `Bearer ${ctx.getToken()}` } },
        auth: { persistSession: false, autoRefreshToken: false },
      },
    );
    const { data: building, error } = await supabase
      .from("buildings")
      .select("*, building_tags(tags(name)), building_architects(architects(name))")
      .eq("slug", slug)
      .maybeSingle();
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    if (!building) return { content: [{ type: "text", text: `Nu există clădire cu slug '${slug}'.` }], isError: true };
    const { data: images, error: imagesError } = await supabase
      .from("building_images")
      .select("id, image_url, caption, caption_en, caption_fr, sort_order")
      .eq("building_id", building.id)
      .order("sort_order");
    if (imagesError) return { content: [{ type: "text", text: imagesError.message }], isError: true };
    const { building_tags, building_architects, ...fields } = building;
    const result = {
      ...fields,
      tags: embeddedTagNames(building_tags),
      architects: embeddedArchitectNames(building_architects),
      images: images ?? [],
    };
    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      structuredContent: result,
    };
  },
});
