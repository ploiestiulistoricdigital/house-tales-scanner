// Compiled by `tsc` only, never imported or run. It fails to compile if a
// select built from the fragments stops giving Supabase typed rows: each
// `@ts-expect-error` below must still be an error, and the plain lines must not be.
import { supabase } from "@/integrations/supabase/client";
import { ARCHITECT_EMBED, TAG_EMBED, architectEmbed } from "@/lib/building-relations";

export async function selectsStayTyped() {
  const { data } = await supabase
    .from("buildings")
    .select(`id, slug, ${TAG_EMBED}, ${architectEmbed("building_architects(count)")}` as const);
  const row = data![0];

  const tagName: string = row.building_tags[0].tags!.name;
  const architectName: string = row.building_architects[0].architects!.name;
  const count: number = row.building_architects[0].architects!.building_architects[0].count;

  // @ts-expect-error not a column
  void row.nope;
  // @ts-expect-error a name is a string
  const wrong: number = row.building_architects[0].architects!.name;

  const { data: plain } = await supabase
    .from("buildings")
    .select(`id, ${TAG_EMBED}, ${ARCHITECT_EMBED}` as const);
  const plainName: string = plain![0].building_architects[0].architects!.name;

  return [tagName, architectName, count, wrong, plainName];
}
