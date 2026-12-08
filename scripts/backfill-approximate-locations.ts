// One-time run (issue #132): fills in the Approximate location of existing
// Buildings and lists the Addresses that were not found. Safe to run again.
//
//   bun scripts/backfill-approximate-locations.ts
//
// Reads SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (bun loads .env).
import { createClient } from "@supabase/supabase-js";
import { backfill, lookupPoint } from "../src/lib/geocode";

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY first.");
  process.exit(1);
}
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

const { data, error } = await supabase
  .from("buildings")
  .select("id, name, address, location, approximate_location")
  .order("name");
if (error) throw new Error(error.message);

console.log(`Updating ${new URL(SUPABASE_URL).host}: ${data.length} buildings`);
let filled = 0;
const missing = await backfill(data, lookupPoint, async (id, point) => {
  const { error } = await supabase
    .from("buildings")
    .update({ approximate_location: point })
    .eq("id", id);
  if (error) throw new Error(error.message);
  filled++;
});

console.log(`Filled ${filled}.`);
if (missing.length) {
  console.log(
    `Not found (${missing.length}). A Building without a Location here stays off the map:`,
  );
  for (const { name, address } of missing) {
    const hasLocation = data.some((b) => b.name === name && b.location);
    console.log(`  - ${name}: ${address}${hasLocation ? " (has a Location)" : ""}`);
  }
}
