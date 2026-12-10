import { createClient } from "@supabase/supabase-js";
import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { locationInput, safeImageUrl } from "./validation";
import { findTagIds, tagsInput } from "./tag-helpers";
import { architectsInput, findArchitectIds } from "./architect-helpers";
import { createBuilding, supabaseBuildingStore } from "../../building-save";

export default defineTool({
  name: "create_building",
  title: "Creează clădire",
  description: "Adaugă o clădire nouă în catalog. Necesită drept de administrator.",
  inputSchema: {
    slug: z.string().min(1).max(120).regex(/^[a-z0-9-]+$/, "Doar litere mici, cifre și liniuțe."),
    name: z.string().min(1).max(200),
    address: z.string().max(300).optional(),
    location: locationInput,
    short_description: z.string().max(500).optional(),
    history: z.string().max(50000).optional(),
    year_built: z.string().max(50).optional(),
    cover_image_url: safeImageUrl.optional(),
    tags: tagsInput,
    architects: architectsInput,
  },
  annotations: { readOnlyHint: false, destructiveHint: false },
  handler: async ({ tags, architects, location, ...input }, ctx) => {
    if (!ctx.isAuthenticated()) {
      return { content: [{ type: "text", text: "Neautentificat." }], isError: true };
    }
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_PUBLISHABLE_KEY!,
      {
        global: { headers: { Authorization: `Bearer ${ctx.getToken()}` } },
        auth: { persistSession: false, autoRefreshToken: false },
      },
    );
    const { data: isAdmin, error: roleError } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", ctx.getUserId())
      .eq("role", "admin")
      .maybeSingle();
    if (roleError) return { content: [{ type: "text", text: roleError.message }], isError: true };
    if (!isAdmin) return { content: [{ type: "text", text: "Necesită rol de administrator." }], isError: true };

    // Resolve before writing, so an unknown tag creates nothing.
    const found = await findTagIds(supabase, tags);
    if ("error" in found) return { content: [{ type: "text", text: found.error }], isError: true };

    const foundArchitects = await findArchitectIds(supabase, architects);
    if ("error" in foundArchitects)
      return { content: [{ type: "text", text: foundArchitects.error }], isError: true };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    let saved;
    try {
      saved = await createBuilding(
        { store: supabaseBuildingStore(supabaseAdmin) },
        { ...input, location, tagIds: found.ids, architectIds: foundArchitects.ids },
      );
    } catch (error) {
      return { content: [{ type: "text", text: (error as Error).message }], isError: true };
    }
    const { building: data, failed } = saved;
    if (failed.tags) {
      const text = `Clădirea a fost creată (id: ${data.id}), dar etichetele nu au fost salvate: ${failed.tags}`;
      return { content: [{ type: "text", text }], isError: true };
    }
    if (failed.architects) {
      const text = `Clădirea a fost creată (id: ${data.id}), dar arhitecții nu au fost salvați: ${failed.architects}`;
      return { content: [{ type: "text", text }], isError: true };
    }
    return {
      content: [{ type: "text", text: `Clădirea "${data.name}" a fost creată (id: ${data.id}).` }],
      structuredContent: { building: data },
    };
  },
});
