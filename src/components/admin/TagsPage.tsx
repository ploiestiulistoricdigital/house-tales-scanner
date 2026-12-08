import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { createTag, deleteTag, updateTag } from "@/lib/tags.functions";
import { sortTags, TAG_COLUMNS, type Tag } from "@/lib/tags";
import { useI18n } from "@/lib/i18n";
import { ConfirmDialog } from "@/components/ConfirmDialog";

type TagRow = Tag & { building_tags: { count: number }[] };

const EMPTY = { name: "", name_en: "", name_fr: "" };
const inputCls = "w-full rounded-md border border-border/70 px-3 py-3 text-base bg-background";

export function TagsPage() {
  const qc = useQueryClient();
  const { t } = useI18n();
  const create = useServerFn(createTag);
  const update = useServerFn(updateTag);
  const remove = useServerFn(deleteTag);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [values, setValues] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<TagRow | null>(null);

  const {
    data: tags,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["admin-tags"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tags")
        .select(`${TAG_COLUMNS}, building_tags(count)`);
      if (error) throw error;
      return data as unknown as TagRow[];
    },
  });

  const countOf = (tag: TagRow) => tag.building_tags[0]?.count ?? 0;

  function refresh() {
    qc.invalidateQueries({ queryKey: ["admin-tags"] });
    qc.removeQueries({ queryKey: ["tags"] });
    qc.removeQueries({ queryKey: ["building-tags"] });
  }

  function reset() {
    setEditingId(null);
    setValues(EMPTY);
  }

  function startEdit(tag: Tag) {
    setEditingId(tag.id);
    setValues({ name: tag.name, name_en: tag.name_en ?? "", name_fr: tag.name_fr ?? "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!values.name.trim()) return;
    setSaving(true);
    try {
      const data = {
        name: values.name.trim(),
        name_en: values.name_en.trim() || null,
        name_fr: values.name_fr.trim() || null,
      };
      if (editingId) await update({ data: { id: editingId, ...data } });
      else await create({ data });
      reset();
      refresh();
    } catch (e: any) {
      toast.error(
        e?.message === "TAG_NAME_TAKEN"
          ? t("tags.admin.nameTaken")
          : (e?.message ?? t("form.saveFailed")),
      );
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    const { id } = pendingDelete;
    setPendingDelete(null);
    try {
      await remove({ data: { id } });
      if (editingId === id) reset();
      refresh();
    } catch (e: any) {
      toast.error(e?.message ?? t("form.saveFailed"));
    }
  }

  const sorted = sortTags(tags ?? [], "ro") as TagRow[];

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl px-4 py-8">
        <h2 className="text-xl sm:text-2xl font-semibold mb-6">{t("tags.admin.title")}</h2>

        <form
          onSubmit={onSubmit}
          className="mb-8 space-y-3 rounded-md border border-border/70 bg-muted/30 p-3 sm:p-4"
        >
          <h3 className="text-base font-medium">
            {editingId ? t("tags.admin.edit") : t("tags.admin.new")}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {(["name", "name_en", "name_fr"] as const).map((key) => {
              const lang = key === "name" ? "ro" : key.slice(-2);
              return (
                <label key={key} className="block">
                  <span className="mb-1.5 block text-xs uppercase tracking-widest text-muted-foreground">
                    {t(`lang.${lang}`)}
                  </span>
                  <input
                    className={inputCls}
                    value={values[key]}
                    maxLength={80}
                    required={key === "name"}
                    onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
                  />
                </label>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={saving || !values.name.trim()}
              className="min-h-11 rounded-md bg-primary text-primary-foreground px-4 py-2 text-base font-medium hover:bg-primary/90 disabled:opacity-50"
            >
              {saving ? t("form.saving") : editingId ? t("form.save") : t("form.create")}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={reset}
                className="min-h-11 rounded-md border px-4 py-2 text-base hover:bg-accent"
              >
                {t("common.cancel")}
              </button>
            )}
          </div>
        </form>

        {isLoading ? (
          <p className="text-muted-foreground">{t("admin.loading")}</p>
        ) : isError ? (
          <div className="rounded-lg border border-destructive/50 bg-destructive/5 p-12 text-center text-base text-destructive">
            {t("tags.admin.error")}
          </div>
        ) : sorted.length === 0 ? (
          <div className="rounded-lg border border-dashed p-12 text-center text-base text-muted-foreground">
            {t("tags.admin.empty")}
          </div>
        ) : (
          <div className="rounded-lg border border-border/70 overflow-x-auto">
            <table className="w-full text-base">
              <tbody>
                {sorted.map((tag) => (
                  <tr key={tag.id} className="border-t border-border/70 first:border-t-0">
                    <td className="px-4 py-3">
                      <div className="font-medium">{tag.name}</div>
                      <div className="text-sm text-muted-foreground">
                        {[tag.name_en, tag.name_fr].filter(Boolean).join(" · ")}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-muted-foreground whitespace-nowrap">
                      {t("tags.admin.count", { n: countOf(tag) })}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => startEdit(tag)}
                          className="p-2 hover:bg-accent rounded inline-flex items-center justify-center"
                          aria-label={`${t("admin.edit")}: ${tag.name}`}
                          title={t("admin.edit")}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setPendingDelete(tag)}
                          className="p-2 hover:bg-destructive/10 hover:text-destructive rounded inline-flex items-center justify-center"
                          aria-label={`${t("admin.delete")}: ${tag.name}`}
                          title={t("admin.delete")}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(o) => !o && setPendingDelete(null)}
        title={t("tags.admin.confirmDelete.title")}
        description={
          pendingDelete
            ? t("tags.admin.confirmDelete", { name: pendingDelete.name, n: countOf(pendingDelete) })
            : undefined
        }
        confirmLabel={t("common.delete")}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
