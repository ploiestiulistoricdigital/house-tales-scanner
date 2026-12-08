import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { sortTags, TAG_COLUMNS, tagName } from "@/lib/tags";
import { useI18n } from "@/lib/i18n";

export function TagPicker({
  selected,
  onChange,
}: {
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  const { t, lang } = useI18n();
  const { data: tags, isError } = useQuery({
    queryKey: ["tags"],
    queryFn: async () => {
      const { data, error } = await supabase.from("tags").select(TAG_COLUMNS);
      if (error) throw error;
      return data;
    },
  });

  return (
    <fieldset className="rounded-md border border-border/70 bg-muted/20 p-3 sm:p-4">
      <legend className="px-1 text-base font-medium">{t("field.tags")}</legend>
      {isError ? (
        <p className="text-sm text-destructive">{t("tags.admin.error")}</p>
      ) : !tags ? (
        <p className="text-sm text-muted-foreground">{t("admin.loading")}</p>
      ) : (
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {sortTags(tags, lang).map((tag) => (
            <label key={tag.id} className="inline-flex items-center gap-2 min-h-11 cursor-pointer">
              <input
                type="checkbox"
                className="h-4 w-4 accent-primary"
                checked={selected.includes(tag.id)}
                onChange={(e) =>
                  onChange(
                    e.target.checked
                      ? [...selected, tag.id]
                      : selected.filter((id) => id !== tag.id),
                  )
                }
              />
              {tagName(tag, lang)}
            </label>
          ))}
        </div>
      )}
      {/* New tab so unsaved form input is not lost. */}
      <Link
        to="/admin/tags"
        target="_blank"
        className="mt-2 inline-block text-sm text-primary underline"
      >
        {t("tags.admin.manage")}
      </Link>
    </fieldset>
  );
}
