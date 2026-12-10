import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { authorizeAdmin, isToolFailure } from "../admin";

export default defineTool({
  name: "delete_building",
  title: "Șterge clădire",
  description: "Șterge definitiv o clădire și galeria ei. Necesită rol admin.",
  inputSchema: {
    id: z.string().uuid().describe("ID-ul clădirii de șters."),
  },
  annotations: { readOnlyHint: false, destructiveHint: true },
  handler: async ({ id }, ctx) => {
    const auth = await authorizeAdmin(ctx);
    if (isToolFailure(auth)) return auth;

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("buildings").delete().eq("id", id);
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return { content: [{ type: "text", text: `Clădirea ${id} a fost ștearsă.` }] };
  },
});
