import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { ARCHITECT_COLUMNS, resolveArchitectNames } from "@/lib/architects";

export const architectsInput = z
  .array(z.string().max(120))
  .max(50)
  .optional()
  .describe(
    "Numele unor arhitecți existenți (vezi `list_architects`). Lipsă: arhitecții rămân neschimbați; listă goală: sunt eliminați toți.",
  );

export function embeddedArchitectNames(rows: unknown): string[] {
  return ((rows ?? []) as { architects: { name: string } | null }[])
    .flatMap((row) => (row.architects ? [row.architects.name] : []))
    .sort((a, b) => a.localeCompare(b, "ro"));
}

/** `ids` is undefined when no architects were given. */
export async function findArchitectIds(
  supabase: SupabaseClient,
  names: string[] | undefined,
): Promise<{ ids?: string[] } | { error: string }> {
  if (!names) return {};
  const { data, error } = await supabase.from("architects").select(ARCHITECT_COLUMNS);
  if (error) return { error: error.message };
  const { ids, unknown } = resolveArchitectNames(names, data);
  if (unknown.length)
    return { error: `Arhitecți inexistenți: ${unknown.join(", ")}. Folosește list_architects.` };
  return { ids };
}
