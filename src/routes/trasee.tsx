import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { useEffect, useMemo } from "react";
import { z } from "zod";
import leafletCss from "leaflet/dist/leaflet.css?url";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";
import { TrailMap } from "@/components/TrailMap";
import { pick } from "@/components/HeritageListPage";
import { embeddedTags, filterByTag, TAG_COLUMNS, tagName, tagsInUse } from "@/lib/tags";
import { groupByPoint, markerLabel, pointFor, trailIcon } from "@/lib/trail";
import { directionsUrl } from "@/lib/location";

const searchSchema = z.object({ tag: fallback(z.string(), "").optional() });

async function fetchBuildings() {
  const { data, error } = await supabase
    .from("buildings")
    .select(
      `id, slug, name, name_en, name_fr, address, address_en, address_fr, location, approximate_location, cover_image_url, building_tags(tags(${TAG_COLUMNS}))` as const,
    );
  if (error) {
    console.error(error);
    return null;
  }
  return data.map(({ building_tags, ...b }) => ({ ...b, tags: embeddedTags(building_tags) }));
}

const DESCRIPTION = "Alege un traseu și descoperă pe hartă clădirile istorice din Ploiești.";

export const Route = createFileRoute("/trasee")({
  loader: () => fetchBuildings(),
  head: () => ({
    meta: [
      { title: "Trasee — Ploieștiul Istoric Digital" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Trasee — Ploieștiul Istoric Digital" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "stylesheet", href: leafletCss }],
  }),
  validateSearch: zodValidator(searchSchema),
  component: Trasee,
});

type Building = NonNullable<Awaited<ReturnType<typeof fetchBuildings>>>[number];

function Trasee() {
  const { t, lang } = useI18n();
  const navigate = useNavigate({ from: "/trasee" });
  const { tag } = Route.useSearch();
  const buildings = Route.useLoaderData();

  const tags = useMemo(() => tagsInUse(buildings ?? [], lang), [buildings, lang]);
  // An unknown or no longer used tag in the address means none is picked.
  const activeTag = tags.find((tg) => tg.id === tag);

  useEffect(() => {
    // A failed load says nothing about the address, so leave it alone.
    if (buildings && tag !== undefined && !activeTag) navigate({ search: {}, replace: true });
  }, [buildings, tag, activeTag, navigate]);

  const trail = useMemo(() => {
    if (!activeTag) return [];
    return filterByTag(buildings ?? [], activeTag.id)
      .map((b) => ({
        ...b,
        title: pick(lang, b.name, b.name_en, b.name_fr) ?? b.name,
        place: pick(lang, b.address, b.address_en, b.address_fr),
      }))
      .sort((a, b) => a.title.localeCompare(b.title, lang));
  }, [buildings, activeTag, lang]);

  const markers = useMemo(
    () =>
      groupByPoint(trail).map((group) => ({
        ...group,
        name: markerLabel(group.items.map((i) => i.building.title)),
        title:
          group.items.map((i) => i.building.title).join(", ") +
          (group.approximate ? ` (${t("trails.approximate")})` : ""),
      })),
    [trail, t],
  );

  return (
    <div className="min-h-screen flex flex-col">
      <SiteNav />

      <section className="mx-auto max-w-6xl px-4 pt-10 sm:pt-14 pb-24 flex-1 w-full">
        <div className="border-b border-border/70 pb-3 mb-6">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold">{t("nav.trasee")}</h1>
        </div>

        {buildings === null ? (
          <p className="rounded-md border-2 border-destructive/50 p-16 text-center text-destructive italic bg-destructive/5 text-lg">
            {t("home.error")}
          </p>
        ) : tags.length === 0 ? (
          <p className="text-muted-foreground italic text-lg">{t("trails.empty")}</p>
        ) : (
          <>
            <p className="mb-4 text-muted-foreground text-lg">{t("trails.intro")}</p>
            <nav aria-label={t("trails.choose")} className="mb-8 flex flex-wrap gap-2">
              {tags.map((tg) => (
                <Link
                  key={tg.id}
                  to="/trasee"
                  search={{ tag: tg.id }}
                  resetScroll={false}
                  aria-current={tg.id === activeTag?.id ? "true" : undefined}
                  className={`inline-flex items-center gap-2 min-h-11 rounded-md border px-3 text-sm font-medium transition-colors ${
                    tg.id === activeTag?.id
                      ? "bg-primary text-primary-foreground border-primary"
                      : "border-border/70 hover:bg-accent/40"
                  }`}
                >
                  {tagName(tg, lang)}
                  <span className="text-xs opacity-70">{filterByTag(buildings, tg.id).length}</span>
                </Link>
              ))}
            </nav>
          </>
        )}

        {activeTag && (
          <>
            <TrailMap
              markers={markers}
              icon={trailIcon(activeTag.name)}
              label={`${t("map.title")}: ${tagName(activeTag, lang)}`}
              renderPopup={(marker) => (
                <ul className="divide-y divide-border/70">
                  {marker.items.map(({ building, approximate }) => (
                    <li key={building.id} className="py-2 first:pt-0 last:pb-0">
                      <PopupEntry building={building} approximate={approximate} />
                    </li>
                  ))}
                </ul>
              )}
            />
            {markers.some((m) => m.approximate) && (
              <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
                <span className="trail-marker trail-marker--approximate inline-block h-4 w-4 shrink-0" />
                {t("trails.approximate")}
              </p>
            )}

            <h2 className="mt-10 mb-4 font-display text-xl sm:text-2xl font-semibold">
              {tagName(activeTag, lang)} · {trail.length}{" "}
              {trail.length === 1 ? t("home.records.one") : t("home.records.many")}
            </h2>
            <ul className="divide-y divide-border/70 border-y border-border/70">
              {trail.map((b) => {
                const point = pointFor(b);
                return (
                  <li key={b.id}>
                    <Link
                      to="/b/$slug"
                      params={{ slug: b.slug }}
                      className="block py-3 hover:bg-accent/20"
                    >
                      <span className="font-display text-lg font-semibold">{b.title}</span>
                      {b.place && (
                        <span className="block text-sm text-muted-foreground">{b.place}</span>
                      )}
                      {(!point || point.approximate) && (
                        <span className="block text-sm italic text-muted-foreground">
                          {t(point ? "trails.approximate" : "trails.offMap")}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>

      <SiteFooter />
    </div>
  );
}

function PopupEntry({
  building,
  approximate,
}: {
  building: Building & { title: string; place: string | null };
  approximate: boolean;
}) {
  const { t } = useI18n();
  // Directions search the Romanian Address when there is no Location.
  const directions = directionsUrl(building.location, building.address);
  return (
    <div className="space-y-1">
      {building.cover_image_url && (
        <img
          src={building.cover_image_url}
          alt=""
          className="h-28 w-full rounded-sm object-cover"
        />
      )}
      <Link
        to="/b/$slug"
        params={{ slug: building.slug }}
        className="block font-display text-base font-semibold underline"
      >
        {building.title}
      </Link>
      {building.place && <span className="block">{building.place}</span>}
      {approximate && (
        <span className="block italic text-muted-foreground">{t("trails.approximate")}</span>
      )}
      {directions && (
        <a
          href={directions}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block py-1 underline"
        >
          {t("trails.directions")}
        </a>
      )}
    </div>
  );
}
