import { createClient } from "@supabase/supabase-js";
import { defineTool } from "@lovable.dev/mcp-js";
import { ARCHITECT_COLUMNS, sortArchitects } from "@/lib/architects";

export default defineTool({
  name: "list_architects",
  title: "Listează arhitecții",
  description: "Returnează arhitecții existenți care pot fi puși pe o clădire.",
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
    const { data, error } = await supabase.from("architects").select(ARCHITECT_COLUMNS);
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    const architects = sortArchitects(data, "ro");
    return {
      content: [{ type: "text", text: JSON.stringify(architects, null, 2) }],
      structuredContent: { architects },
    };
  },
});
