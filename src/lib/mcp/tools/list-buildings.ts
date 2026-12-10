import { createClient } from "@supabase/supabase-js";
import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { embeddedArchitectNames } from "./architect-helpers";
import { embeddedTagNames } from "./tag-helpers";

export default defineTool({
  name: "list_buildings",
  title: "Listează clădirile",
  description:
    "Returnează toate clădirile din catalog (nume, slug, adresă, descriere scurtă, etichete).",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (_input, ctx) => {
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_PUBLISHABLE_KEY!,
      {
        global: { headers: { Authorization: `Bearer ${ctx.getToken()}` } },
        auth: { persistSession: false, autoRefreshToken: false },
      },
    );
    const { data, error } = await supabase
      .from("buildings")
      .select(
        "id, slug, name, address, short_description, year_built, cover_image_url, building_tags(tags(name)), building_architects(architects(name))",
      )
      .order("name");
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    const buildings = data.map(({ building_tags, building_architects, ...b }) => ({
      ...b,
      tags: embeddedTagNames(building_tags),
      architects: embeddedArchitectNames(building_architects),
    }));
    return {
      content: [{ type: "text", text: JSON.stringify(buildings, null, 2) }],
      structuredContent: { buildings },
    };
  },
});
