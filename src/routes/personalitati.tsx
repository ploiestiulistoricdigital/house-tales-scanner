import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { useEffect, useState } from "react";
import { z } from "zod";
import { HeritageListPage, fetchHeritageItems } from "@/components/HeritageListPage";

const searchSchema = z.object({ q: fallback(z.coerce.string(), "").optional() });

export const Route = createFileRoute("/personalitati")({
  validateSearch: zodValidator(searchSchema),
  // Typing changes the address; that must not fetch the list again each time.
  staleTime: 60_000,
  loader: () => fetchHeritageItems("oameni_povesti"),
  head: () => ({
    meta: [
      { title: "Personalități — Ploieștiul Istoric Digital" },
      {
        name: "description",
        content: "Oameni și povești care au dat identitate orașului Ploiești.",
      },
    ],
  }),
  component: PersonalitatiPage,
});

function PersonalitatiPage() {
  const { q = "" } = Route.useSearch();
  const navigate = useNavigate({ from: "/personalitati" });
  // The box has its own state: reading it back from the address would move the cursor.
  const [query, setQuery] = useState(q);
  useEffect(() => setQuery(q), [q]);

  const changeQuery = (value: string) => {
    setQuery(value);
    navigate({ search: value ? { q: value } : {}, replace: true, resetScroll: false });
  };

  return (
    <HeritageListPage
      category="oameni_povesti"
      titleKey="nav.personalitati"
      introKey="heritageItems.personalitati.intro"
      items={Route.useLoaderData()}
      search={{
        query,
        onQueryChange: changeQuery,
        placeholderKey: "heritageItems.personalitati.search.placeholder",
        emptyKey: "heritageItems.personalitati.search.empty",
      }}
    />
  );
}
