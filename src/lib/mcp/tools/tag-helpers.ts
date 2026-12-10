import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { resolveTagNames, TAG_COLUMNS } from "@/lib/tags";

export const tagsInput = z
  .array(z.string().max(80))
  .max(100)
  .optional()
  .describe(
    "Numele în română ale unor etichete existente (vezi `list_tags`). Lipsă: etichetele rămân neschimbate; listă goală: sunt eliminate toate.",
  );

/** `ids` is undefined when no tags were given. */
export async function findTagIds(
  supabase: SupabaseClient,
  names: string[] | undefined,
): Promise<{ ids?: string[] } | { error: string }> {
  if (!names) return {};
  const { data, error } = await supabase.from("tags").select(TAG_COLUMNS);
  if (error) return { error: error.message };
  const { ids, unknown, ambiguous } = resolveTagNames(names, data);
  if (unknown.length)
    return { error: `Etichete inexistente: ${unknown.join(", ")}. Folosește list_tags.` };
  if (ambiguous.length)
    return { error: `Nume ambiguu pentru etichete: ${ambiguous.join(", ")}. Folosește numele exact din list_tags.` };
  return { ids };
}
