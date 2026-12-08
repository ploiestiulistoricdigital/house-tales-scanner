import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assertRateLimit } from "@/lib/rate-limit";
import type { Database } from "@/integrations/supabase/types";

const tagInput = z.object({
  name: z.string().trim().min(1).max(80),
  name_en: z.string().trim().max(80).optional().nullable(),
  name_fr: z.string().trim().max(80).optional().nullable(),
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

// Postgres unique_violation on tags_name_unique; the admin page translates it.
function tagError(error: { code?: string; message: string }) {
  return new Error(error.code === "23505" ? "TAG_NAME_TAKEN" : error.message);
}

export const createTag = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: z.infer<typeof tagInput>) => tagInput.parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    await assertRateLimit(context.userId, "tags:mutate", 60, 300);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin.from("tags").insert(data).select().single();
    if (error) throw tagError(error);
    return row;
  });

export const updateTag = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: z.infer<typeof tagInput> & { id: string }) =>
    z.object({ id: z.string().uuid() }).merge(tagInput).parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    await assertRateLimit(context.userId, "tags:mutate", 60, 300);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { id, ...rest } = data;
    const { data: row, error } = await supabaseAdmin
      .from("tags")
      .update(rest)
      .eq("id", id)
      .select()
      .single();
    if (error) throw tagError(error);
    return row;
  });

export const deleteTag = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    await assertRateLimit(context.userId, "tags:mutate", 60, 300);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // building_tags rows go with it (ON DELETE CASCADE); buildings stay.
    const { error } = await supabaseAdmin.from("tags").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
