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
  name: "list_buildings",
  title: "Listează clădirile",
  description:
    "Returnează toate clădirile din catalog (nume, slug, adresă, descriere scurtă, etichete).",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (_input, ctx) => {
    const supabase = clientFor(ctx.getToken() ?? "");
    const { data, error } = await supabase
      .from("buildings")
      .select(
        `id, slug, name, address, short_description, year_built, cover_image_url, ${TAG_NAMES_EMBED}, ${ARCHITECT_NAMES_EMBED}` as const,
      )
      .order("name");
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    const buildings = data.map(({ building_tags, building_architects, ...b }) => ({
      ...b,
      tags: tagNames(building_tags),
      architects: architectNames(building_architects),
    }));
    return {
      content: [{ type: "text", text: JSON.stringify(buildings, null, 2) }],
      structuredContent: { buildings },
    };
  },
});
