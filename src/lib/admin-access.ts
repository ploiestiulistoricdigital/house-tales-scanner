// The one rule for "who is an admin": a `user_roles` row with role `admin`.
// Server functions, the MCP tools and the browser all ask through here. It
// imports nothing server-only, so the browser can use it too; the callers
// bring their own Supabase client, which keeps every query under the caller's
// RLS. This is the security boundary for server-side writes; client-side use
// is UX only.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../integrations/supabase/types";

export const FORBIDDEN_MESSAGE = "Forbidden: admin role required";

/** Throws on a failed lookup, so an error is never mistaken for "not an admin". */
export async function isAdmin(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<boolean> {
  const { data, error } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (error) throw new Error(error.message);
  return Boolean(data);
}

type AdminContext = { supabase: SupabaseClient<Database>; userId: string };

export async function assertAdmin(ctx: AdminContext): Promise<void> {
  if (!(await isAdmin(ctx.supabase, ctx.userId))) throw new Error(FORBIDDEN_MESSAGE);
}

export type MutationLimit = { key: string; max: number; windowSeconds: number };
type RateLimiter = (
  userId: string,
  key: string,
  max: number,
  windowSeconds: number,
) => Promise<void>;

/** Every admin mutation is limited per user and entity unless it asks for its own limit. */
export function defaultMutationLimit(entity: string): MutationLimit {
  return { key: `${entity}:mutate`, max: 60, windowSeconds: 300 };
}

/** Admin check first, so a non-admin never uses up a limit. */
export async function authorizeAdminMutation(
  ctx: AdminContext,
  limit: MutationLimit,
  rateLimit: RateLimiter,
): Promise<void> {
  await assertAdmin(ctx);
  await rateLimit(ctx.userId, limit.key, limit.max, limit.windowSeconds);
}
