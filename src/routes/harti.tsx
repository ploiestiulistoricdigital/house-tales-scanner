import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/page-head";
import { ComingSoonPage } from "@/components/ComingSoonPage";

export const Route = createFileRoute("/harti")({
  head: () => pageHead({ title: "Hărți", noindex: true }),
  component: () => <ComingSoonPage titleKey="nav.harti" />,
});
