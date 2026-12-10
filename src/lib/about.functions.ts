import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireAdmin } from "@/lib/require-admin";
import { imageUrlOrEmpty } from "@/lib/image-url";
import { RICH_FIELDS } from "@/lib/rich-fields";
import { sanitizeRichFields } from "@/lib/rich-text";

const aboutContentInput = z.object({
  title: z.string().trim().max(200).default(""),
  title_en: z.string().trim().max(200).optional().nullable(),
  title_fr: z.string().trim().max(200).optional().nullable(),
  description: z.string().max(50000).default(""),
  description_en: z.string().max(50000).optional().nullable(),
  description_fr: z.string().max(50000).optional().nullable(),
});

const teamMemberInput = z.object({
  name: z.string().trim().min(1).max(2000),
  name_en: z.string().trim().max(2000).optional().nullable(),
  name_fr: z.string().trim().max(2000).optional().nullable(),
  role: z.string().max(3000).optional().nullable(),
  role_en: z.string().max(3000).optional().nullable(),
  role_fr: z.string().max(3000).optional().nullable(),
  photo_url: imageUrlOrEmpty.optional().nullable(),
  sort_order: z.number().int().min(0).max(9999).default(0),
});

export const updateAboutContent = createServerFn({ method: "POST" })
  .middleware([requireAdmin({ entity: "about" })])
  .inputValidator((d: z.infer<typeof aboutContentInput>) => aboutContentInput.parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const payload = sanitizeRichFields(data, RICH_FIELDS.about_content);
    const { data: row, error } = await supabaseAdmin
      .from("about_content")
      .update(payload)
      .eq("id", 1)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return row;
  });

export const createTeamMember = createServerFn({ method: "POST" })
  .middleware([requireAdmin({ entity: "about" })])
  .inputValidator((d: z.infer<typeof teamMemberInput>) => teamMemberInput.parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const payload = { ...sanitizeRichFields(data, RICH_FIELDS.team_member), photo_url: data.photo_url || null };
    const { data: row, error } = await supabaseAdmin
      .from("team_members")
      .insert(payload)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return row;
  });

export const updateTeamMember = createServerFn({ method: "POST" })
  .middleware([requireAdmin({ entity: "about" })])
  .inputValidator((d: z.infer<typeof teamMemberInput> & { id: string }) =>
    z.object({ id: z.string().uuid() }).merge(teamMemberInput).parse(d),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { id, ...rest } = data;
    const payload = { ...sanitizeRichFields(rest, RICH_FIELDS.team_member), photo_url: rest.photo_url || null };
    const { data: row, error } = await supabaseAdmin
      .from("team_members")
      .update(payload)
      .eq("id", id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return row;
  });

export const deleteTeamMember = createServerFn({ method: "POST" })
  .middleware([requireAdmin({ entity: "about" })])
  .inputValidator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("team_members").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const reorderTeamMembers = createServerFn({ method: "POST" })
  .middleware([requireAdmin({ entity: "about" })])
  .inputValidator((d: { ids: string[] }) =>
    z.object({ ids: z.array(z.string().uuid()).min(1).max(200) }).parse(d),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const results = await Promise.all(
      data.ids.map((id, index) =>
        supabaseAdmin.from("team_members").update({ sort_order: index }).eq("id", id),
      ),
    );
    const failed = results.find((r) => r.error);
    if (failed?.error) throw new Error(failed.error.message);
    return { ok: true };
  });
