import { redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { isAdmin } from "@/lib/admin-access";

/**
 * Route guard for the admin area: only users with the `admin` role may enter.
 * Runs client-side (the `_authenticated` layout is ssr:false), so the Supabase
 * bearer token is attached by the registered function middleware.
 */
export async function requireAdminRoute() {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    throw redirect({ to: "/auth", search: { next: undefined } });
  }

  // A failed lookup keeps the user out, the same as not being an admin.
  const admin = await isAdmin(supabase, userData.user.id).catch(() => false);
  if (!admin) throw redirect({ to: "/" });
  return { isAdmin: true as const };
}
