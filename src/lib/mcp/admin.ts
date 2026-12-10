// What every MCP write tool does first: check the caller is signed in, build a
// Supabase client that acts as them, and check they are an admin.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { isAdmin } from "../admin-access";
import type { Database } from "../../integrations/supabase/types";

type ToolContext = {
  isAuthenticated(): boolean;
  getToken(): string | undefined;
  getUserId(): string | undefined;
};

const fail = (text: string) => ({
  content: [{ type: "text" as const, text }],
  isError: true as const,
});
export type ToolFailure = ReturnType<typeof fail>;

export function clientFor(token: string): SupabaseClient<Database> {
  return createClient<Database>(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** The caller's own client when they are an admin, else the result to return. */
export async function authorizeAdmin(
  ctx: ToolContext,
  makeClient: (token: string) => SupabaseClient<Database> = clientFor,
): Promise<{ supabase: SupabaseClient<Database>; userId: string } | ToolFailure> {
  if (!ctx.isAuthenticated()) return fail("Neautentificat.");
  const supabase = makeClient(ctx.getToken() ?? "");
  const userId = ctx.getUserId() ?? "";
  try {
    if (!(await isAdmin(supabase, userId))) return fail("Necesită rol de administrator.");
  } catch (error) {
    return fail((error as Error).message);
  }
  return { supabase, userId };
}

/** Narrows the result of `authorizeAdmin` to the failure case. */
export function isToolFailure(
  result: Awaited<ReturnType<typeof authorizeAdmin>>,
): result is ToolFailure {
  return "isError" in result;
}
