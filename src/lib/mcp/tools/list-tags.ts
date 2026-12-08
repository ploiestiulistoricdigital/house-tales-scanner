import { createClient } from "@supabase/supabase-js";
import { defineTool } from "@lovable.dev/mcp-js";
import { sortTags, TAG_COLUMNS } from "@/lib/tags";

export default defineTool({
  name: "list_tags",
  title: "Listează etichetele",
  description: "Returnează etichetele existente care pot fi puse pe o clădire.",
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
    const { data, error } = await supabase.from("tags").select(TAG_COLUMNS);
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    const tags = sortTags(data, "ro");
    return {
      content: [{ type: "text", text: JSON.stringify(tags, null, 2) }],
      structuredContent: { tags },
    };
  },
});
