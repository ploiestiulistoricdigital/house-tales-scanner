export const RICH_TEXT_ALLOWED_TAGS = ["p", "br", "strong", "b", "em", "i", "u", "ul", "ol", "li", "blockquote"];
const ALLOWED_TAG_SET = new Set(RICH_TEXT_ALLOWED_TAGS);

// Dependency-free allowlist sanitizer, tailored to the fixed, tiny tag set a
// heritage-item description or building history can ever contain: no
// attributes are ever allowed to survive (so no href/on*/style injection
// vectors), and any tag not on the allowlist is stripped entirely, taking its
// attributes with it. Works identically in the browser and in Node (server
// functions, SSR) with no DOM dependency — dompurify/isomorphic-dompurify
// pull in jsdom, which breaks under Netlify's ESM server runtime
// ("__dirname is not defined in ES module scope").
export function sanitizeRichText(html: string): string {
  let out = html.replace(/<!--[\s\S]*?-->/g, "");
  out = out.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "");
  out = out.replace(/<\/?([a-zA-Z][a-zA-Z0-9]*)\b[^>]*>/g, (match, tagName: string) => {
    const name = tagName.toLowerCase();
    if (!ALLOWED_TAG_SET.has(name)) return "";
    return match.startsWith("</") ? `</${name}>` : `<${name}>`;
  });
  return out;
}

// Every rich field also has an English and a French variant, `field_en` and `field_fr`.
const LANGUAGE_SUFFIXES = ["", "_en", "_fr"];

/**
 * Sanitizes the rich `fields` of `data` and their language variants. Only
 * strings are touched: null, undefined and absent keys stay as they are, and
 * the other fields come back unchanged. `data` itself is not modified.
 */
export function sanitizeRichFields<T extends object>(data: T, fields: readonly string[]): T {
  const out = { ...data } as Record<string, unknown>;
  for (const field of fields) {
    for (const suffix of LANGUAGE_SUFFIXES) {
      const value = out[field + suffix];
      if (typeof value === "string") out[field + suffix] = sanitizeRichText(value);
    }
  }
  return out as T;
}

export function looksLikeHtml(text: string): boolean {
  return /<[a-z][\s\S]*>/i.test(text);
}

export type RichBlocks =
  | { kind: "html"; html: string }
  | { kind: "paragraphs"; paragraphs: string[] };

/**
 * How to show a stored rich-text value: markup comes back already sanitized,
 * and legacy plain text comes back as its paragraphs (split on blank lines),
 * to be rendered as text and never injected.
 */
export function richBlocks(value: string): RichBlocks {
  if (looksLikeHtml(value)) return { kind: "html", html: sanitizeRichText(value) };
  return { kind: "paragraphs", paragraphs: value.split(/\n\s*\n/).filter(Boolean) };
}

// For short, plain-text teasers (card excerpts, line-clamped summaries) where
// embedding block-level HTML would fight the clamp: strips tags and collapses
// the block-boundary whitespace they implied.
export function toPlainText(text: string): string {
  if (!looksLikeHtml(text)) return text;
  return text
    .replace(/<(p|div|li|br|blockquote)\b[^>]*>/gi, " ")
    .replace(/<\/(p|div|li|blockquote)>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// One-time upgrade path for legacy plain-text records (no HTML tags yet):
// turns blank-line-separated paragraphs into <p> blocks so they display and
// edit the same way as freshly-authored rich text.
export function plainTextToHtml(text: string): string {
  const paragraphs = text.split(/\n\s*\n/).filter((p) => p.trim().length > 0);
  if (paragraphs.length === 0) return "";
  return paragraphs.map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br>")}</p>`).join("\n\n");
}

export function toEditableHtml(value: string): string {
  if (!value) return "";
  return looksLikeHtml(value) ? value : plainTextToHtml(value);
}

// Like chunkText, but splits on block-element boundaries (</p>, </ul>,
// </ol>) instead of blank lines, so a chunk boundary never lands inside a
// tag and corrupts the markup sent for translation.
export function chunkRichText(html: string, maxChars = 1500): string[] {
  const blocks = html.match(/[\s\S]*?<\/(?:p|ul|ol|blockquote)>|[\s\S]+$/gi)?.filter(Boolean) ?? [html];
  const chunks: string[] = [];
  let current = "";
  for (const block of blocks) {
    const candidate = current ? `${current}\n\n${block}` : block;
    if (candidate.length > maxChars && current) {
      chunks.push(current);
      current = block;
    } else {
      current = candidate;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}
