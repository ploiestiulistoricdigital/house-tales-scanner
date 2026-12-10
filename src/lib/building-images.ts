import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

/** Where a new image goes so that it comes last: one after the highest order, or 0 for the first. */
export function nextImagePosition(existingOrders: number[]): number {
  return existingOrders.length === 0 ? 0 : Math.max(...existingOrders) + 1;
}

/** The order for a new image on a Building, read from the images it already has. */
export async function appendPosition(supabase: SupabaseClient<Database>, buildingId: string): Promise<number> {
  const { data, error } = await supabase.from("building_images").select("sort_order").eq("building_id", buildingId);
  if (error) throw new Error(error.message);
  return nextImagePosition((data ?? []).map((row) => row.sort_order));
}
