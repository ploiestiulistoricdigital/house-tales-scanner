import { createClient } from "@supabase/supabase-js";
import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { locationInput, safeImageUrl } from "./validation";
import { findTagIds, tagsInput } from "./tag-helpers";
import { architectsInput, findArchitectIds } from "./architect-helpers";
import { supabaseBuildingStore, updateBuilding } from "../../building-save";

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
    let saved;
    try {
      saved = await updateBuilding({ store: supabaseBuildingStore(supabaseAdmin) }, id, {
        ...rest,
        location,
        tagIds: found.ids,
        architectIds: foundArchitects.ids,
      });
    } catch (error) {
      return { content: [{ type: "text", text: (error as Error).message }], isError: true };
    }
    const { building: data, failed } = saved;
    if (failed.tags) {
      const text = `Clădirea a fost actualizată (id: ${id}), dar etichetele nu au fost salvate: ${failed.tags}`;
      return { content: [{ type: "text", text }], isError: true };
    }
    if (failed.architects) {
      const text = `Clădirea a fost actualizată (id: ${id}), dar arhitecții nu au fost salvați: ${failed.architects}`;
      return { content: [{ type: "text", text }], isError: true };
    }
    return {
      content: [{ type: "text", text: `Clădirea "${data.name}" actualizată.` }],
      structuredContent: { building: data },
    };
  },
});
