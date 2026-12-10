import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { clientFor } from "../admin";
import {
  ARCHITECT_NAMES_EMBED,
  TAG_NAMES_EMBED,
  architectNames,
  tagNames,
} from "../../building-relations";

export default defineTool({
  name: "get_building",
  title: "Detalii clădire",
  description: "Returnează detalii complete despre o clădire (după slug) inclusiv galeria de imagini și etichetele.",
  inputSchema: {
    slug: z.string().min(1).describe("Slug-ul clădirii, ex: 'casa-batllo'."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ slug }, ctx) => {
    const supabase = clientFor(ctx.getToken() ?? "");
    const { data: building, error } = await supabase
      .from("buildings")
      .select(`*, ${TAG_NAMES_EMBED}, ${ARCHITECT_NAMES_EMBED}` as const)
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
      tags: tagNames(building_tags),
      architects: architectNames(building_architects),
      images: images ?? [],
    };
    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      structuredContent: result,
    };
  },
});
