export const SITE_NAME = "Ploieștiul Istoric Digital";
export const SITE_TITLE = `${SITE_NAME} — Memoria orașului în spațiul digital`;
export const SITE_DESCRIPTION =
  "Descoperă istoria Ploieștiului prin clădiri, oameni, hărți și documente, într-o călătorie digitală prin trecutul unui oraș cu o moștenire remarcabilă.";

export type HeadMeta =
  | { title: string }
  | { name: string; content: string }
  | { property: string; content: string };

/**
 * The `<head>` meta of a public page. `<title>`, `og:title` and `twitter:title`
 * are always the same string, the description and image tags each come as a
 * set, and a page without a description or image leaves the root's defaults
 * in place for them.
 */
export function pageHead({
  title,
  description,
  image,
  type = "website",
  noindex = false,
  exact = false,
}: {
  title: string;
  description?: string | null;
  image?: string | null;
  type?: string;
  noindex?: boolean;
  /** Use `title` as is, without the site name appended. */
  exact?: boolean;
}): { meta: HeadMeta[] } {
  const full = exact ? title : `${title} — ${SITE_NAME}`;
  return {
    meta: [
      { title: full },
      { property: "og:title", content: full },
      { name: "twitter:title", content: full },
      { property: "og:type", content: type },
      ...(description
        ? [
            { name: "description", content: description },
            { property: "og:description", content: description },
            { name: "twitter:description", content: description },
          ]
        : []),
      ...(image
        ? [
            { property: "og:image", content: image },
            { name: "twitter:image", content: image },
          ]
        : []),
      ...(noindex ? [{ name: "robots", content: "noindex" }] : []),
    ],
  };
}
