import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { ArrowRight, ChevronLeft, ChevronRight, FileText, Landmark, ScrollText, Users, Compass } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { AtomLogo } from "@/components/AtomLogo";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";
import { PartnerLogo } from "@/components/PartnerLogo";
import { BeforeAfterSlider } from "@/components/BeforeAfterSlider";
import { toPlainText } from "@/lib/rich-text";

type AntitezaPair = {
  id: string;
  before_image_url: string;
  after_image_url: string;
  before_caption: string | null;
  before_caption_en: string | null;
  before_caption_fr: string | null;
  after_caption: string | null;
  after_caption_en: string | null;
  after_caption_fr: string | null;
};

async function fetchAntitezaPairs(): Promise<AntitezaPair[]> {
  const { data, error } = await supabase
    .from("antiteza_pairs")
    .select(
      "id, before_image_url, after_image_url, before_caption, before_caption_en, before_caption_fr, after_caption, after_caption_en, after_caption_fr",
    )
    .order("sort_order")
    .order("created_at");
  if (error) {
    console.error(error);
    return [];
  }
  return data;
}

type StorySummary = {
  slug: string;
  title: string;
  title_en: string | null;
  title_fr: string | null;
  description: string | null;
  description_en: string | null;
  description_fr: string | null;
  image_url: string | null;
};

async function fetchFeaturedStories(): Promise<StorySummary[]> {
  const { data, error } = await supabase
    .from("heritage_items")
    .select("slug, title, title_en, title_fr, description, description_en, description_fr, image_url")
    .eq("category", "poveste_din_oras")
    .order("sort_order")
    .order("created_at");
  if (error) {
    console.error(error);
    return [];
  }
  return data;
}

const HERITAGE_TEASER_CATEGORIES = ["locuri_disparute", "oameni_povesti", "documente_arhiva"] as const;
type HeritageTeaserCategory = (typeof HERITAGE_TEASER_CATEGORIES)[number];

async function fetchFeaturedHeritageItems(): Promise<Record<HeritageTeaserCategory, string | null>> {
  const featured: Record<HeritageTeaserCategory, string | null> = {
    locuri_disparute: null,
    oameni_povesti: null,
    documente_arhiva: null,
  };
  const { data, error } = await supabase
    .from("heritage_items")
    .select("category, image_url")
    .order("sort_order")
    .order("created_at");
  if (error) {
    console.error(error);
    return featured;
  }
  for (const row of data) {
    if (featured[row.category as HeritageTeaserCategory] === null) {
      featured[row.category as HeritageTeaserCategory] = row.image_url;
    }
  }
  return featured;
}

async function loadHomeData() {
  const [stories, heritageImages, antitezaPairs] = await Promise.all([
    fetchFeaturedStories(),
    fetchFeaturedHeritageItems(),
    fetchAntitezaPairs(),
  ]);
  return { stories, heritageImages, antitezaPairs };
}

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

const PARTNERS = [
  { name: "Primăria Ploiești", src: "/partners/primaria-ploiesti.jpg", href: "https://ploiesti.ro/" },
  { name: "Consiliul Județean Prahova", src: "/partners/consiliul-judetean-prahova.jpg", href: "https://cjph.ro/" },
  {
    name: 'Biblioteca Județeană "Nicolae Iorga" Ploiești',
    src: "/partners/biblioteca-nicolae-iorga.jpg",
    href: "https://bibliotecaprahova.ro/",
  },
  {
    name: "Muzeul Județean de Istorie și Arheologie Prahova",
    src: "/partners/muzeul-judetean-prahova.jpg",
    href: "https://muzeuldeistorieprahova.ro/",
  },
  { name: "HEVECO", src: "/partners/heveco.jpg", href: "https://heveco.ro/" },
  { name: "WAM Romania", src: "/partners/wam-romania.jpg", href: "https://wamgroup.ro/ro/wamro/home" },
  { name: "Consproiect S.A.", src: "/partners/consproiect.jpg", href: "https://www.consproiect.ro/" },
  { name: "Elipso Design", src: "/partners/elipso-design.jpeg", href: "https://www.elipsodesign.ro/" },
];

const MEDIA_PARTNERS = [
  { name: "DADA TV", src: "/partners/dada-tv.jpg", href: "https://dadatv.ro/" },
  { name: "Ploiestii.ro", src: "/partners/ploiestii-ro.png", href: "https://ploiestii.ro/" },
  { name: "Observatorul Prahovean", src: "/partners/observatorul-prahovean.png", href: "https://www.observatorulph.ro/" },
];

export const Route = createFileRoute("/")({
  loader: () => loadHomeData(),
  head: () => ({
    meta: [
      { title: "Ploieștiul Istoric Digital — Memoria orașului în spațiul digital" },
      {
        name: "description",
        content:
          "Descoperă istoria Ploieștiului prin clădiri, oameni, hărți și documente, într-o călătorie digitală prin trecutul unui oraș cu o moștenire remarcabilă.",
      },
      {
        property: "og:title",
        content: "Ploieștiul Istoric Digital — Memoria orașului în spațiul digital",
      },
      {
        property: "og:description",
        content:
          "Descoperă istoria Ploieștiului prin clădiri, oameni, hărți și documente, într-o călătorie digitală prin trecutul unui oraș cu o moștenire remarcabilă.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: Home,
});

function Home() {
  const { t, lang } = useI18n();
  const { stories, heritageImages, antitezaPairs } = Route.useLoaderData();
  const [storyIndex, setStoryIndex] = useState(0);
  const story = stories.length > 0 ? stories[storyIndex % stories.length] : null;
  const showStoryArrows = stories.length > 1;
  const goToPrevStory = () => setStoryIndex((i) => (i - 1 + stories.length) % stories.length);
  const goToNextStory = () => setStoryIndex((i) => (i + 1) % stories.length);
  const [antitezaIndex, setAntitezaIndex] = useState(0);
  const antitezaPair = antitezaPairs.length > 0 ? antitezaPairs[antitezaIndex % antitezaPairs.length] : null;

  const showAntitezaArrows = antitezaPairs.length > 1;
  const goToPrevAntiteza = () => setAntitezaIndex((i) => (i - 1 + antitezaPairs.length) % antitezaPairs.length);
  const goToNextAntiteza = () => setAntitezaIndex((i) => (i + 1) % antitezaPairs.length);
  const categoryDefs = [
    {
      titleKey: "landing.categories.card1.title",
      descKey: "landing.categories.card1.desc",
      icon: Landmark,
      category: "locuri_disparute" as const,
      to: "/istoria-ploiestiului" as const,
    },
    {
      titleKey: "landing.categories.card2.title",
      descKey: "landing.categories.card2.desc",
      icon: Users,
      category: "oameni_povesti" as const,
      to: "/personalitati" as const,
    },
    {
      titleKey: "landing.categories.card3.title",
      descKey: "landing.categories.card3.desc",
      icon: FileText,
      category: "documente_arhiva" as const,
      to: "/arhiva" as const,
    },
  ];
  const storyTitle = story ? pick(lang, story.title, story.title_en, story.title_fr) ?? story.title : null;
  const storyExcerpt = story
    ? toPlainText(pick(lang, story.description, story.description_en, story.description_fr) ?? "") || null
    : null;

  return (
    <div className="min-h-screen flex flex-col">
      <SiteNav />

      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <img
            src="/ploiesti-1902.jpg"
            alt=""
            width={1600}
            height={900}
            className="h-full w-full object-cover sepia-[0.15]"
            loading="eager"
            decoding="async"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-foreground/85 via-foreground/45 to-foreground/20" />
        </div>
        <div className="mx-auto max-w-6xl px-4 py-20 sm:py-28 md:py-36">
          <div className="max-w-2xl">
            <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-semibold leading-[1.08] tracking-tight text-background text-readable-strong">
              {t("brand.title")}
            </h1>
            <p className="mt-3 font-display italic text-2xl sm:text-3xl text-background/95 text-readable-strong">
              {t("brand.tagline")}
            </p>
            <p className="mt-6 text-lg sm:text-xl text-background/90 max-w-xl font-serif leading-relaxed text-readable-strong">
              {t("landing.description")}
            </p>
            <Link
              to="/patrimoniu"
              className="mt-10 inline-flex items-center gap-2 justify-center min-h-11 px-6 py-3 rounded-sm bg-primary text-primary-foreground text-base font-display italic hover:bg-primary/90 transition-colors"
            >
              {t("landing.cta")} →
            </Link>
          </div>
        </div>
        <span className="absolute bottom-4 right-4 text-sm italic text-background/85 text-readable-strong">
          {t("landing.heroPhotoCaption")}
        </span>
      </section>

      <section className="border-t border-border/70 py-10">
        <div className="mx-auto max-w-4xl px-4 flex flex-col items-center gap-2 text-center">
          <AtomLogo size="hero" alt="ATOM Ploiești" className="drop-shadow-sm" />
          <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
            {t("landing.atomCaption")}
          </span>
        </div>
      </section>

      <section className="border-t border-border/70 mx-auto max-w-6xl px-4 py-16 sm:py-24 w-full">
        <div className="ornament-divider mb-10">
          <span className="text-xs uppercase tracking-[0.25em] text-accent whitespace-nowrap">
            {t("landing.categories.eyebrow")}
          </span>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] gap-10 items-start">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-semibold leading-tight">
              {t("landing.categories.title.a")} {t("landing.categories.title.b")}
            </h2>
            <p className="mt-4 text-foreground/80 font-serif leading-relaxed">{t("landing.categories.lead")}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {categoryDefs.map((def) => {
              const imageUrl = heritageImages[def.category];
              const Icon = def.icon;
              return (
                <Link
                  key={def.category}
                  to={def.to}
                  className="group rounded-md overflow-hidden bg-card border border-border/80 hover:border-primary/70 transition-all duration-300"
                >
                  <div className="aspect-[4/3] bg-muted overflow-hidden relative">
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt=""
                        className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-700 sepia-[0.15] group-hover:sepia-0"
                        loading="lazy"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center text-muted-foreground bg-secondary">
                        <Icon className="h-10 w-10" />
                      </div>
                    )}
                  </div>
                  <div className="p-4">
                    <h3 className="font-display text-base font-semibold uppercase tracking-wide group-hover:text-primary transition-colors">
                      {t(def.titleKey)}
                    </h3>
                    <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{t(def.descKey)}</p>
                    <ArrowRight className="mt-3 h-4 w-4 text-primary" />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
        <div className="mt-10 flex justify-center">
          <Link
            to="/patrimoniu"
            className="inline-flex items-center gap-2 justify-center min-h-11 px-5 py-2.5 rounded-md border border-primary/60 text-primary text-sm font-medium uppercase tracking-wider hover:bg-primary/10 transition-colors"
          >
            {t("landing.categories.cta")}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {antitezaPair && (
        <section className="border-t border-border/70 bg-secondary/40 py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] gap-10 items-center">
            <div>
              <span className="text-xs uppercase tracking-[0.25em] text-accent">{t("landing.compare.eyebrow")}</span>
              <h2 className="mt-3 font-display text-2xl sm:text-3xl md:text-4xl font-semibold leading-tight">
                {t("landing.compare.title.a")} <br className="hidden sm:block" /> {t("landing.compare.title.b")}
              </h2>
              <p className="mt-4 text-foreground/80 font-serif leading-relaxed">{t("landing.compare.lead")}</p>
              {showAntitezaArrows && (
                <div className="mt-6 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={goToPrevAntiteza}
                    aria-label={t("landing.compare.prev")}
                    className="inline-flex items-center justify-center h-10 w-10 rounded-full border border-primary/60 text-primary hover:bg-primary/10 transition-colors"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <span className="text-sm text-muted-foreground tabular-nums">
                    {antitezaIndex + 1} / {antitezaPairs.length}
                  </span>
                  <button
                    type="button"
                    onClick={goToNextAntiteza}
                    aria-label={t("landing.compare.next")}
                    className="inline-flex items-center justify-center h-10 w-10 rounded-full border border-primary/60 text-primary hover:bg-primary/10 transition-colors"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </div>
              )}
            </div>
            <BeforeAfterSlider
              key={antitezaPair.id}
              beforeSrc={antitezaPair.before_image_url}
              beforeLabel={t("landing.compare.then")}
              beforeCaption={pick(lang, antitezaPair.before_caption, antitezaPair.before_caption_en, antitezaPair.before_caption_fr)}
              afterSrc={antitezaPair.after_image_url}
              afterLabel={t("landing.compare.now")}
              afterCaption={pick(lang, antitezaPair.after_caption, antitezaPair.after_caption_en, antitezaPair.after_caption_fr)}
            />
          </div>
        </section>
      )}

      {story && (
        <section className="relative overflow-hidden border-t border-border/70 bg-secondary/20 py-16 sm:py-24">
          <div className="relative mx-auto max-w-6xl px-4 grid grid-cols-1 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)] gap-10 items-center">
            <div className="relative mx-auto w-full max-w-xs sm:max-w-none">
              <div className="aspect-[4/3] -rotate-2 rounded-md overflow-hidden border-4 border-background bg-muted shadow-[var(--shadow-warm)]">
                {story.image_url ? (
                  <img
                    src={story.image_url}
                    alt=""
                    className="h-full w-full object-cover sepia-[0.15]"
                    loading="lazy"
                  />
                ) : (
                  <div className="h-full w-full flex items-center justify-center text-muted-foreground bg-secondary">
                    <ScrollText className="h-10 w-10" />
                  </div>
                )}
              </div>
            </div>
            <div>
              <span className="text-xs uppercase tracking-[0.25em] text-accent">{t("landing.story.eyebrow")}</span>
              <h2 className="mt-3 font-display text-2xl sm:text-3xl md:text-4xl font-semibold leading-tight">
                {storyTitle}
              </h2>
              {storyExcerpt && (
                <p className="mt-4 text-foreground/80 font-serif italic leading-relaxed line-clamp-3">
                  {storyExcerpt}
                </p>
              )}
              <div className="mt-6 flex flex-wrap items-center gap-4">
                <Link
                  to="/poveste/$slug"
                  params={{ slug: story.slug }}
                  className="inline-flex items-center gap-2 justify-center min-h-11 px-5 py-2.5 rounded-md border border-primary/60 text-primary text-sm font-medium uppercase tracking-wider hover:bg-primary/10 transition-colors"
                >
                  {t("landing.story.cta")}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                {showStoryArrows && (
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={goToPrevStory}
                      aria-label={t("landing.story.prev")}
                      className="inline-flex items-center justify-center h-10 w-10 rounded-full border border-primary/60 text-primary hover:bg-primary/10 transition-colors"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <span className="text-sm text-muted-foreground tabular-nums">
                      {storyIndex + 1} / {stories.length}
                    </span>
                    <button
                      type="button"
                      onClick={goToNextStory}
                      aria-label={t("landing.story.next")}
                      className="inline-flex items-center justify-center h-10 w-10 rounded-full border border-primary/60 text-primary hover:bg-primary/10 transition-colors"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="relative overflow-hidden border-t border-border/70 bg-secondary/30 py-16 sm:py-24">
        <div className="relative mx-auto max-w-2xl px-4 text-center">
          <Compass className="mx-auto mb-3 h-5 w-5 text-accent" />
          <span className="text-xs uppercase tracking-[0.25em] text-accent">{t("landing.map.eyebrow")}</span>
          <h2 className="mt-3 font-display text-2xl sm:text-3xl md:text-4xl font-semibold leading-tight">
            {t("landing.map.title")}
          </h2>
          <p className="mt-4 text-foreground/80 font-serif leading-relaxed">{t("landing.map.lead")}</p>
          <Link
            to="/trasee"
            className="mt-8 inline-flex items-center gap-2 justify-center min-h-11 px-5 py-2.5 rounded-md border border-primary/60 text-primary text-sm font-medium uppercase tracking-wider hover:bg-primary/10 transition-colors"
          >
            {t("landing.map.cta")}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <section className="border-t border-border/70 bg-secondary/30 py-12">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-sm uppercase tracking-widest text-muted-foreground mb-6 text-center">
            {t("landing.partners.title")}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-8 justify-items-center">
            {PARTNERS.map((partner) => (
              <PartnerLogo key={partner.name} name={partner.name} src={partner.src} href={partner.href} />
            ))}
          </div>

          <div className="my-8 h-px bg-border/70" />

          <h2 className="text-sm uppercase tracking-widest text-muted-foreground mb-6 text-center">
            {t("landing.partnersMedia.title")}
          </h2>
          <div className="flex flex-wrap justify-center gap-x-6 gap-y-8">
            {MEDIA_PARTNERS.map((partner) => (
              <PartnerLogo key={partner.name} name={partner.name} src={partner.src} href={partner.href} />
            ))}
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
