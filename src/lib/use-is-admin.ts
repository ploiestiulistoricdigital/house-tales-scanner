// Whether the signed-in user is an admin, for the admin pages. UX only: the
// server functions check again and are the security boundary.
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { isAdmin } from "@/lib/admin-access";
import { checkIsAdmin } from "@/lib/buildings.functions";

export function useIsAdmin() {
  const checkAdmin = useServerFn(checkIsAdmin);
  return useQuery({
    queryKey: ["is-admin"],
    queryFn: async () => {
      // Client-side role check: works on static/edge deployments where the
      // authenticated server function may not receive the bearer token.
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError || !userData.user) return { isAdmin: false };
      if (await isAdmin(supabase, userData.user.id)) return { isAdmin: true };
      // Fallback to the server function (may resolve roles the client can't read).
      try {
        return await checkAdmin();
      } catch {
        return { isAdmin: false };
      }
    },
  });
}
