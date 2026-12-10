import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { ARCHITECT_COLUMNS, sortArchitects } from "@/lib/architects";
import { useI18n } from "@/lib/i18n";

export function ArchitectPicker({
  selected,
  onChange,
}: {
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  const { t } = useI18n();
  const { data: architects, isError } = useQuery({
    queryKey: ["architects"],
    queryFn: async () => {
      const { data, error } = await supabase.from("architects").select(ARCHITECT_COLUMNS);
      if (error) throw error;
      return data;
    },
  });

  return (
    <fieldset className="rounded-md border border-border/70 bg-muted/20 p-3 sm:p-4">
      <legend className="px-1 text-base font-medium">{t("field.architects")}</legend>
      {isError ? (
        <p className="text-sm text-destructive">{t("architects.admin.error")}</p>
      ) : !architects ? (
        <p className="text-sm text-muted-foreground">{t("admin.loading")}</p>
      ) : (
        <div className="flex max-h-56 flex-wrap gap-x-4 gap-y-1 overflow-y-auto">
          {sortArchitects(architects, "ro").map((a) => (
            <label key={a.id} className="inline-flex items-center gap-2 min-h-11 cursor-pointer">
              <input
                type="checkbox"
                className="h-4 w-4 accent-primary"
                checked={selected.includes(a.id)}
                onChange={(e) =>
                  onChange(
                    e.target.checked ? [...selected, a.id] : selected.filter((id) => id !== a.id),
                  )
                }
              />
              {a.name}
            </label>
          ))}
        </div>
      )}
      {/* New tab so unsaved form input is not lost. */}
      <Link
        to="/admin/architects"
        target="_blank"
        className="mt-2 inline-block text-sm text-primary underline"
      >
        {t("architects.admin.manage")}
      </Link>
    </fieldset>
  );
}
