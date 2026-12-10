import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { requireAdminRoute } from "@/lib/admin-guard";
import { useT } from "@/lib/i18n";

const ArchitectsPage = lazy(() =>
  import("@/components/admin/ArchitectsPage").then((m) => ({ default: m.ArchitectsPage })),
);

function ArchitectsFallback() {
  const t = useT();
  return <div className="p-8 text-muted-foreground">{t("admin.loading")}</div>;
}

export const Route = createFileRoute("/_authenticated/admin_/architects")({
  beforeLoad: () => requireAdminRoute(),
  head: () => ({ meta: [{ title: "Arhitecți — Admin" }] }),
  component: () => (
    <Suspense fallback={<ArchitectsFallback />}>
      <ArchitectsPage />
    </Suspense>
  ),
});
