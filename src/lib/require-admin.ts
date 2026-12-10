// Middleware for server functions that write: the caller must be a signed-in
// admin and inside the per-entity rate limit. It runs before the input is
// validated, so a non-admin cannot probe the validators. A mutation that does
// not declare it is caught by tests/admin-guard.test.ts.
import { createMiddleware } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  authorizeAdminMutation,
  defaultMutationLimit,
  type MutationLimit,
} from "@/lib/admin-access";
import { assertRateLimit } from "@/lib/rate-limit";

export function requireAdmin(options: { entity: string; limit?: MutationLimit }) {
  const limit = options.limit ?? defaultMutationLimit(options.entity);
  return createMiddleware({ type: "function" })
    .middleware([requireSupabaseAuth])
    .server(async ({ next, context }) => {
      await authorizeAdminMutation(context, limit, assertRateLimit);
      return next();
    });
}
