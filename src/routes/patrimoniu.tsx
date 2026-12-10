import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { MapPin, Landmark, ChevronLeft, ChevronRight } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";
import { TagChips } from "@/components/TagChips";
import { filterByTag, tagName, tagsInUse, type Tag } from "@/lib/tags";
import { flattenTags, TAG_EMBED } from "@/lib/building-relations";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { useEffect, useMemo, useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Command, CommandInput, CommandList, CommandItem, CommandEmpty } from "@/components/ui/command";

const searchSchema = z.object({
  page: fallback(z.number().int(), 1).optional(),
  perPage: fallback(z.number().int(), 6).optional(),
  tag: fallback(z.string(), "").optional(),
});

type BuildingSummary = {
  id: string;
  slug: string;
  name: string;
  name_en: string | null;
  name_fr: string | null;
  address: string | null;
  address_en: string | null;
  address_fr: string | null;
  short_description: string | null;
  short_description_en: string | null;
  short_description_fr: string | null;
  cover_image_url: string | null;
  year_built: string | null;
  tags: Tag[];
};

async function fetchBuildings(): Promise<BuildingSummary[] | null> {
  const { data, error } = await supabase
    .from("buildings")
    .select(
      `id, slug, name, name_en, name_fr, address, address_en, address_fr, short_description, short_description_en, short_description_fr, cover_image_url, year_built, ${TAG_EMBED}` as const,
    )
    .order("name");
  if (error) {
    console.error(error);
    return null;
  }
  return data.map(({ building_tags, ...b }) => ({ ...b, tags: flattenTags(building_tags) }));
}

export const Route = createFileRoute("/patrimoniu")({
  loader: () => fetchBuildings(),
  head: () => ({
    meta: [
      { title: "Patrimoniu — Ploieștiul Istoric Digital" },
      {
        name: "description",
        content:
          "Scanează un cod QR de pe o clădire sau răsfoiește arhiva pentru a descoperi istoria clădirilor istorice din Ploiești.",
      },
      { property: "og:title", content: "Patrimoniu — Ploieștiul Istoric Digital" },
      {
        property: "og:description",
        content:
          "Scanează un cod QR de pe o clădire sau răsfoiește arhiva pentru a descoperi istoria clădirilor istorice din Ploiești.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  validateSearch: zodValidator(searchSchema),
  component: Patrimoniu,
});

const PER_PAGE_OPTIONS = [6, 9, 12, 15];

function pick(
  lang: string,
  ro: string | null | undefined,
  en: string | null | undefined,
  fr: string | null | undefined,
): string | null {
  const clean = (s: string | null | undefined) => (s && s.trim() ? s.trim() : null);
  const r = clean(ro);
  const e = clean(en);
  const f = clean(fr);
  if (lang === "en") return e ?? r ?? f ?? null;
  if (lang === "fr") return f ?? r ?? e ?? null;
  return r ?? e ?? f ?? null;
}

// Diacritic-insensitive matching (e.g. typing "Casa" should also match
// "Căsuța…") — NFD-decompose accented letters into base + combining mark,
// then strip the combining marks.
function normalizeSearchText(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function getPageNumbers(current: number, total: number): (number | string)[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const items: (number | string)[] = [1];
  if (current > 3) items.push("...");
  else items.push(2);
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let i = start; i <= end; i++) items.push(i);
  if (current < total - 2) items.push("...");
  else if (total - 1 > current) items.push(total - 1);
  if (!items.includes(total)) items.push(total);
  return [...new Set(items)];
}

function BuildingSearch({ buildings }: { buildings: BuildingSummary[] }) {
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");

  const matches = useMemo(() => {
    const q = normalizeSearchText(query);
    if (!q) return [];
    return buildings
      .filter((b) => normalizeSearchText(pick(lang, b.name, b.name_en, b.name_fr) ?? b.name).includes(q))
      .slice(0, 8);
  }, [buildings, lang, query]);

  return (
    <Command
      shouldFilter={false}
      className="relative w-full sm:max-w-xs overflow-visible rounded-md border border-border/70 bg-background"
    >
      <CommandInput value={query} onValueChange={setQuery} placeholder={t("patrimoniu.search.placeholder")} />
      {query.trim() && (
        <CommandList className="absolute top-full left-0 right-0 z-20 mt-1 rounded-md border border-border/70 bg-popover shadow-md">
          <CommandEmpty>{t("patrimoniu.search.empty")}</CommandEmpty>
          {matches.map((b) => {
            const name = pick(lang, b.name, b.name_en, b.name_fr) ?? b.name;
            return (
              <CommandItem
                key={b.id}
                value={b.id}
                onSelect={() => {
                  setQuery("");
                  navigate({ to: "/b/$slug", params: { slug: b.slug } });
                }}
              >
                {name}
              </CommandItem>
            );
          })}
        </CommandList>
      )}
    </Command>
  );
}

function Patrimoniu() {
  const { t, lang } = useI18n();
  const navigate = useNavigate({ from: "/patrimoniu" });
  const search = Route.useSearch();
  const page = search.page ?? 1;
  const perPage = search.perPage ?? 6;
  const safePerPage = PER_PAGE_OPTIONS.includes(perPage) ? perPage : 6;

  const buildings = Route.useLoaderData();
  const isError = buildings === null;

  const filterTags = useMemo(() => tagsInUse(buildings ?? [], lang), [buildings, lang]);
  // An unknown or no longer used tag in the address means no filter.
  const activeTag = filterTags.some((tg) => tg.id === search.tag) ? search.tag : undefined;
  const filtered = useMemo(() => filterByTag(buildings ?? [], activeTag), [buildings, activeTag]);

  const total = filtered.length;
  const pageCount = Math.max(1, Math.ceil(total / safePerPage));
  const safePage = Math.max(1, Math.min(page, pageCount));

  const paginatedBuildings = useMemo(() => {
    const start = (safePage - 1) * safePerPage;
    return filtered.slice(start, start + safePerPage);
  }, [filtered, safePage, safePerPage]);

  useEffect(() => {
    // A failed load says nothing about the address, so leave it alone.
    if (isError) return;
    if (page !== safePage || perPage !== safePerPage || search.tag !== activeTag) {
      navigate({
        search: {
          page: safePage === 1 ? undefined : safePage,
          perPage: safePerPage === 6 ? undefined : safePerPage,
          tag: activeTag,
        },
        replace: true,
      });
    }
  }, [isError, page, safePage, perPage, safePerPage, search.tag, activeTag, navigate]);

  return (
    <div className="min-h-screen flex flex-col">
      <SiteNav />

      <section className="mx-auto max-w-6xl px-4 pt-10 sm:pt-14 pb-24 flex-1 w-full">
        <div className="flex items-baseline justify-between border-b border-border/70 pb-3 mb-8">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold">{t("home.archive")}</h1>
          {buildings && (
            <span className="text-sm uppercase tracking-widest text-muted-foreground">
              {total} {total === 1 ? t("home.records.one") : t("home.records.many")}
            </span>
          )}
        </div>

        {!isError && buildings && buildings.length > 0 && (
          <div className="mb-8">
            <BuildingSearch buildings={buildings} />
          </div>
        )}

        {filterTags.length > 0 && (
          <nav aria-label={t("patrimoniu.filter.label")} className="mb-8 flex flex-wrap gap-2">
            {[undefined, ...filterTags].map((tg) => (
              <Link
                key={tg?.id ?? "all"}
                to="/patrimoniu"
                // Changing the filter drops `page`, returning to page 1.
                search={{ perPage: search.perPage, tag: tg?.id }}
                aria-current={tg?.id === activeTag ? "true" : undefined}
                className={`inline-flex items-center min-h-11 rounded-md border px-3 text-sm font-medium transition-colors ${
                  tg?.id === activeTag
                    ? "bg-primary text-primary-foreground border-primary"
                    : "border-border/70 hover:bg-accent/40"
                }`}
              >
                {tg ? tagName(tg, lang) : t("patrimoniu.filter.all")}
              </Link>
            ))}
          </nav>
        )}

        {isError ? (
          <div className="rounded-md border-2 border-destructive/50 p-16 text-center text-destructive italic bg-destructive/5 text-lg leading-relaxed">
            {t("home.error")}
          </div>
        ) : !buildings || buildings.length === 0 ? (
          <div className="rounded-md border-2 border-dashed border-border p-16 text-center text-muted-foreground italic bg-card/40 text-lg leading-relaxed">
            {t("home.empty")}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
              {paginatedBuildings.map((b) => {
                const name = pick(lang, b.name, b.name_en, b.name_fr) ?? b.name;
                const address = pick(lang, b.address, b.address_en, b.address_fr);
                const shortDesc = pick(lang, b.short_description, b.short_description_en, b.short_description_fr);
                return (
                  <Link
                    key={b.id}
                    to="/b/$slug"
                    params={{ slug: b.slug }}
                    className="group rounded-md overflow-hidden bg-card border border-border/80 hover:border-primary/70 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_20px_50px_-20px_oklch(0.35_0.12_42/0.45)]"
                  >
                    <div className="aspect-[4/3] bg-muted overflow-hidden relative">
                      {b.cover_image_url ? (
                        <>
                          <img
                            src={b.cover_image_url}
                            alt={name}
                            width={400}
                            height={300}
                            className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-700 sepia-[0.1] group-hover:sepia-0"
                            loading="lazy"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-foreground/35 via-transparent to-transparent" />
                        </>
                      ) : (
                        <div className="h-full w-full flex items-center justify-center text-muted-foreground bg-secondary">
                          <Landmark className="h-12 w-12" />
                        </div>
                      )}
                      {b.year_built && (
                        <span className="absolute top-3 right-3 rounded-sm bg-background/90 backdrop-blur px-2.5 py-1.5 text-xs font-semibold tracking-widest uppercase text-foreground border border-border/60">
                          {b.year_built}
                        </span>
                      )}
                    </div>
                    <div className="p-5">
                      <h2 className="font-display text-xl sm:text-2xl font-semibold group-hover:text-primary transition-colors leading-tight">
                        {name}
                      </h2>
                      {address && (
                        <p className="mt-2 text-sm sm:text-base text-muted-foreground flex items-center gap-1.5">
                          <MapPin className="h-4 w-4 shrink-0 text-accent" />
                          {address}
                        </p>
                      )}
                      {shortDesc && (
                        <p className="mt-3 text-sm sm:text-base text-muted-foreground line-clamp-2 font-serif italic leading-relaxed">
                          {shortDesc}
                        </p>
                      )}
                      <TagChips tags={b.tags} className="mt-3" />
                    </div>
                  </Link>
                );
              })}
            </div>
            <PaginationControls page={safePage} perPage={safePerPage} total={total} pageCount={pageCount} />
          </>
        )}
      </section>

      <SiteFooter />
    </div>
  );
}

function PaginationControls({
  page,
  perPage,
  total,
  pageCount,
}: {
  page: number;
  perPage: number;
  total: number;
  pageCount: number;
}) {
  const { t } = useI18n();
  const navigate = useNavigate({ from: "/patrimoniu" });
  if (total <= PER_PAGE_OPTIONS[0]) return null;

  const pageBase =
    "inline-flex items-center justify-center min-h-9 min-w-9 px-2 rounded-md border border-border/70 text-sm font-medium transition-colors hover:bg-accent/40";
  const pageActive = "bg-primary text-primary-foreground border-primary hover:bg-primary/90";
  const pageDisabled = "pointer-events-none opacity-40 cursor-default hover:bg-transparent";

  return (
    <div className="mt-10 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
      <div className="flex items-center justify-center sm:justify-start gap-2">
        <span className="text-sm text-muted-foreground">{t("home.pagination.perPage")}:</span>
        <Select
          value={String(perPage)}
          onValueChange={(value) => {
            const n = Number(value);
            navigate({ search: (prev) => ({ ...prev, perPage: n === 6 ? undefined : n, page: undefined }) });
          }}
        >
          <SelectTrigger className="h-9 w-[4.5rem]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PER_PAGE_OPTIONS.map((n) => (
              <SelectItem key={n} value={String(n)}>
                {n}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center justify-center gap-2">
        {page <= 1 ? (
          <span className={`${pageBase} ${pageDisabled}`} aria-label={t("home.pagination.prev")}>
            <ChevronLeft className="h-4 w-4" />
          </span>
        ) : (
          <Link
            to="/patrimoniu"
            search={(prev) => ({ ...prev, page: page - 1 === 1 ? undefined : page - 1 })}
            className={pageBase}
            aria-label={t("home.pagination.prev")}
          >
            <ChevronLeft className="h-4 w-4" />
          </Link>
        )}

        {getPageNumbers(page, pageCount).map((p, i) =>
          p === "..." ? (
            <span key={`ellipsis-${i}`} className="px-1 text-muted-foreground text-sm">
              …
            </span>
          ) : p === page ? (
            <span key={p} className={`${pageBase} ${pageActive}`} aria-current="page">
              {p}
            </span>
          ) : (
            <Link
              key={p}
              to="/patrimoniu"
              search={(prev) => ({ ...prev, page: p === 1 ? undefined : p })}
              className={pageBase}
            >
              {p}
            </Link>
          ),
        )}

        {page >= pageCount ? (
          <span className={`${pageBase} ${pageDisabled}`} aria-label={t("home.pagination.next")}>
            <ChevronRight className="h-4 w-4" />
          </span>
        ) : (
          <Link
            to="/patrimoniu"
            search={(prev) => ({ ...prev, page: page + 1 })}
            className={pageBase}
            aria-label={t("home.pagination.next")}
          >
            <ChevronRight className="h-4 w-4" />
          </Link>
        )}
      </div>

      <div className="text-sm text-muted-foreground text-center sm:text-right">
        {t("home.pagination.pageOf", { page, total: pageCount })}
      </div>
    </div>
  );
}
