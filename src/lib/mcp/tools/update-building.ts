import { createClient } from "@supabase/supabase-js";
import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { locationInput, safeImageUrl } from "./validation";
import { normalizeLocation } from "../../location";
import { findTagIds, tagsInput } from "./tag-helpers";
import { architectsInput, findArchitectIds } from "./architect-helpers";
import { approximateLocationPatch } from "../../geocode";

export default defineTool({
  name: "update_building",
  title: "Actualizează clădire",
  description: "Modifică una sau mai multe proprietăți ale unei clădiri existente. Necesită rol admin.",
  inputSchema: {
    id: z.string().uuid().describe("ID-ul clădirii de modificat."),
    slug: z.string().min(1).max(120).regex(/^[a-z0-9-]+$/).optional(),
    name: z.string().min(1).max(200).optional(),
    address: z.string().max(300).optional(),
    location: locationInput,
    short_description: z.string().max(500).optional(),
    history: z.string().max(50000).optional(),
    year_built: z.string().max(50).optional(),
    cover_image_url: safeImageUrl.optional(),
    tags: tagsInput,
    architects: architectsInput,
  },
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
  handler: async ({ id, tags, architects, location, ...rest }, ctx) => {
    // An empty location removes the stored one.
    const updates = location === undefined ? rest : { ...rest, location: normalizeLocation(location) };
    if (!ctx.isAuthenticated()) return { content: [{ type: "text", text: "Neautentificat." }], isError: true };
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_PUBLISHABLE_KEY!,
      {
        global: { headers: { Authorization: `Bearer ${ctx.getToken()}` } },
        auth: { persistSession: false, autoRefreshToken: false },
      },
    );
    const { data: isAdmin } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", ctx.getUserId())
      .eq("role", "admin")
      .maybeSingle();
    if (!isAdmin) return { content: [{ type: "text", text: "Necesită rol de administrator." }], isError: true };

    // Resolve before writing, so an unknown tag changes nothing.
    const found = await findTagIds(supabase, tags);
    if ("error" in found) return { content: [{ type: "text", text: found.error }], isError: true };

    const foundArchitects = await findArchitectIds(supabase, architects);
    if ("error" in foundArchitects)
      return { content: [{ type: "text", text: foundArchitects.error }], isError: true };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (rest.address !== undefined) {
      const { data: stored } = await supabaseAdmin
        .from("buildings")
        .select("address, approximate_location")
        .eq("id", id)
        .maybeSingle();
      Object.assign(updates, await approximateLocationPatch(rest.address, stored));
    }
    // A tags-only call has no column to update; just check the building exists.
    const query = Object.keys(updates).length
      ? supabaseAdmin.from("buildings").update(updates).eq("id", id).select().single()
      : supabaseAdmin.from("buildings").select().eq("id", id).single();
    const { data, error } = await query;
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    if (found.ids) {
      const { error: tagError } = await supabaseAdmin.rpc("set_building_tags", {
        p_building_id: id,
        p_tag_ids: found.ids,
      });
      if (tagError) return { content: [{ type: "text", text: tagError.message }], isError: true };
    }
    if (foundArchitects.ids) {
      const { error: architectError } = await supabaseAdmin.rpc("set_building_architects", {
        p_building_id: id,
        p_architect_ids: foundArchitects.ids,
      });
      if (architectError)
        return { content: [{ type: "text", text: architectError.message }], isError: true };
    }
    return {
      content: [{ type: "text", text: `Clădirea "${data.name}" actualizată.` }],
      structuredContent: { building: data },
    };
  },
});
