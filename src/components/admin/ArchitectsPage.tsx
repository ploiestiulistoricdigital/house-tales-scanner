import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { GitMerge, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  createArchitect,
  deleteArchitect,
  mergeArchitects,
  updateArchitect,
} from "@/lib/architects.functions";
import { ARCHITECT_COLUMNS, sortArchitects, type Architect } from "@/lib/architects";
import { useI18n } from "@/lib/i18n";
import { ConfirmDialog } from "@/components/ConfirmDialog";

type Row = Architect & { building_architects: { count: number }[] };

const EMPTY = { name: "", personality_id: "" };
const inputCls = "w-full rounded-md border border-border/70 px-3 py-3 text-base bg-background";

export function ArchitectsPage() {
  const qc = useQueryClient();
  const { t } = useI18n();
  const create = useServerFn(createArchitect);
  const update = useServerFn(updateArchitect);
  const remove = useServerFn(deleteArchitect);
  const merge = useServerFn(mergeArchitects);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [values, setValues] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Row | null>(null);
  const [merging, setMerging] = useState<{ from: Row; into: string } | null>(null);

  const { data: architects, isLoading, isError } = useQuery({
    queryKey: ["admin-architects"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("architects")
        .select(`${ARCHITECT_COLUMNS}, building_architects(count)`);
      if (error) throw error;
      return data as unknown as Row[];
    },
  });

  // Personalities an Architect can point to: the "oameni_povesti" items.
  const { data: personalities } = useQuery({
    queryKey: ["admin-architect-personalities"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("heritage_items")
        .select("id, title")
        .eq("category", "oameni_povesti")
        .order("title");
      if (error) throw error;
      return data;
    },
  });

  const countOf = (a: Row) => a.building_architects[0]?.count ?? 0;
  const personalityTitle = (id: string | null) =>
    personalities?.find((p) => p.id === id)?.title ?? null;

  function refresh() {
    qc.invalidateQueries({ queryKey: ["admin-architects"] });
    qc.removeQueries({ queryKey: ["architects"] });
    qc.removeQueries({ queryKey: ["building-architects"] });
  }

  function reset() {
    setEditingId(null);
    setValues(EMPTY);
  }

  function startEdit(a: Architect) {
    setEditingId(a.id);
    setValues({ name: a.name, personality_id: a.personality_id ?? "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function failure(e: any) {
    toast.error(
      e?.message === "ARCHITECT_NAME_TAKEN"
        ? t("architects.admin.nameTaken")
        : e?.message === "ARCHITECT_NAME_INVALID"
          ? t("architects.admin.nameInvalid")
          : (e?.message ?? t("form.saveFailed")),
    );
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!values.name.trim()) return;
    setSaving(true);
    try {
      const data = { name: values.name.trim(), personality_id: values.personality_id || null };
      if (editingId) await update({ data: { id: editingId, ...data } });
      else await create({ data });
      reset();
      refresh();
    } catch (e) {
      failure(e);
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
    } catch (e) {
      failure(e);
    }
  }

  async function confirmMerge() {
    if (!merging?.into) return;
    const { from, into } = merging;
    setMerging(null);
    try {
      await merge({ data: { from: from.id, into } });
      if (editingId === from.id) reset();
      refresh();
    } catch (e) {
      failure(e);
    }
  }

  const sorted = sortArchitects(architects ?? [], "ro") as Row[];
  const mergeTarget = merging ? sorted.find((a) => a.id === merging.into) : null;

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl px-4 py-8">
        <h2 className="text-xl sm:text-2xl font-semibold mb-6">{t("architects.admin.title")}</h2>

        <form
          onSubmit={onSubmit}
          className="mb-8 space-y-3 rounded-md border border-border/70 bg-muted/30 p-3 sm:p-4"
        >
          <h3 className="text-base font-medium">
            {editingId ? t("architects.admin.edit") : t("architects.admin.new")}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1.5 block text-xs uppercase tracking-widest text-muted-foreground">
                {t("architects.admin.name")}
              </span>
              <input
                className={inputCls}
                value={values.name}
                maxLength={120}
                required
                onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs uppercase tracking-widest text-muted-foreground">
                {t("architects.admin.personality")}
              </span>
              <select
                className={inputCls}
                value={values.personality_id}
                onChange={(e) => setValues((v) => ({ ...v, personality_id: e.target.value }))}
              >
                <option value="">{t("architects.admin.noPersonality")}</option>
                {personalities?.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </label>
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
            {t("architects.admin.error")}
          </div>
        ) : sorted.length === 0 ? (
          <div className="rounded-lg border border-dashed p-12 text-center text-base text-muted-foreground">
            {t("architects.admin.empty")}
          </div>
        ) : (
          <div className="rounded-lg border border-border/70 overflow-x-auto">
            <table className="w-full text-base">
              <tbody>
                {sorted.map((a) => (
                  <tr key={a.id} className="border-t border-border/70 first:border-t-0">
                    <td className="px-4 py-3">
                      <div className="font-medium">{a.name}</div>
                      {a.personality_id && (
                        <div className="text-sm text-muted-foreground">
                          {personalityTitle(a.personality_id) ?? "…"}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-muted-foreground whitespace-nowrap">
                      {t("architects.admin.count", { n: countOf(a) })}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => startEdit(a)}
                          className="p-2 hover:bg-accent rounded inline-flex items-center justify-center"
                          aria-label={`${t("admin.edit")}: ${a.name}`}
                          title={t("admin.edit")}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setMerging({ from: a, into: "" })}
                          disabled={sorted.length < 2}
                          className="p-2 hover:bg-accent rounded inline-flex items-center justify-center disabled:opacity-40"
                          aria-label={`${t("architects.admin.merge")}: ${a.name}`}
                          title={t("architects.admin.merge")}
                        >
                          <GitMerge className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setPendingDelete(a)}
                          className="p-2 hover:bg-destructive/10 hover:text-destructive rounded inline-flex items-center justify-center"
                          aria-label={`${t("admin.delete")}: ${a.name}`}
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

      {merging && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md space-y-4 rounded-md bg-background p-5 shadow-lg">
            <h3 className="text-lg font-semibold">
              {t("architects.admin.merge.title", { name: merging.from.name })}
            </h3>
            <p className="text-sm text-muted-foreground">{t("architects.admin.merge.help")}</p>
            <select
              className={inputCls}
              value={merging.into}
              onChange={(e) => setMerging({ ...merging, into: e.target.value })}
            >
              <option value="">{t("architects.admin.merge.choose")}</option>
              {sorted
                .filter((a) => a.id !== merging.from.id)
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
            </select>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setMerging(null)}
                className="min-h-11 rounded-md border px-4 py-2 hover:bg-accent"
              >
                {t("common.cancel")}
              </button>
              <button
                onClick={confirmMerge}
                disabled={!mergeTarget}
                className="min-h-11 rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground disabled:opacity-50"
              >
                {t("architects.admin.merge")}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(o) => !o && setPendingDelete(null)}
        title={t("architects.admin.confirmDelete.title")}
        description={
          pendingDelete
            ? t("architects.admin.confirmDelete", {
                name: pendingDelete.name,
                n: countOf(pendingDelete),
              })
            : undefined
        }
        confirmLabel={t("common.delete")}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
