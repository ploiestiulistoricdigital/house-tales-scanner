import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assertRateLimit } from "@/lib/rate-limit";
import { slugifyArchitect } from "@/lib/architects";
import type { Database } from "@/integrations/supabase/types";

const architectInput = z.object({
  name: z.string().trim().min(1).max(120),
  personality_id: z.string().uuid().optional().nullable(),
});

async function assertAdmin(ctx: { supabase: SupabaseClient<Database>; userId: string }) {
  const { data, error } = await ctx.supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", ctx.userId)
    .eq("role", "admin")
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Forbidden: admin role required");
}

// Postgres unique_violation on the name or slug index; the admin page translates it.
function architectError(error: { code?: string; message: string }) {
  return new Error(error.code === "23505" ? "ARCHITECT_NAME_TAKEN" : error.message);
}

/** A name with no letters or digits has no slug, so it cannot be an Architect. */
function slugOf(name: string) {
  const slug = slugifyArchitect(name);
  if (!slug) throw new Error("ARCHITECT_NAME_INVALID");
  return slug;
}

export const createArchitect = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: z.infer<typeof architectInput>) => architectInput.parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    await assertRateLimit(context.userId, "architects:mutate", 60, 300);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin
      .from("architects")
      .insert({ ...data, slug: slugOf(data.name) })
      .select()
      .single();
    if (error) throw architectError(error);
    return row;
  });

export const updateArchitect = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: z.infer<typeof architectInput> & { id: string }) =>
    z.object({ id: z.string().uuid() }).merge(architectInput).parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    await assertRateLimit(context.userId, "architects:mutate", 60, 300);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { id, ...rest } = data;
    const { data: row, error } = await supabaseAdmin
      .from("architects")
      .update({ ...rest, slug: slugOf(rest.name) })
      .eq("id", id)
      .select()
      .single();
    if (error) throw architectError(error);
    return row;
  });

export const deleteArchitect = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    await assertRateLimit(context.userId, "architects:mutate", 60, 300);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // building_architects rows go with it (ON DELETE CASCADE); buildings stay.
    const { error } = await supabaseAdmin.from("architects").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Moves all of `from`'s Buildings to `into`, then deletes `from`. */
export const mergeArchitects = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { from: string; into: string }) =>
    z
      .object({ from: z.string().uuid(), into: z.string().uuid() })
      .refine((v) => v.from !== v.into)
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    await assertRateLimit(context.userId, "architects:mutate", 60, 300);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.rpc("merge_architects", {
      p_from: data.from,
      p_into: data.into,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });
