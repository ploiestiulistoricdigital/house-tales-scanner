import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { requireAdminRoute } from "@/lib/admin-guard";
import { useT } from "@/lib/i18n";

const TagsPage = lazy(() =>
  import("@/components/admin/TagsPage").then((m) => ({ default: m.TagsPage })),
);

function TagsFallback() {
  const t = useT();
  return <div className="p-8 text-muted-foreground">{t("admin.loading")}</div>;
}

export const Route = createFileRoute("/_authenticated/admin_/tags")({
  beforeLoad: () => requireAdminRoute(),
  head: () => ({ meta: [{ title: "Tags — Admin" }] }),
  component: () => (
    <Suspense fallback={<TagsFallback />}>
      <TagsPage />
    </Suspense>
  ),
});
