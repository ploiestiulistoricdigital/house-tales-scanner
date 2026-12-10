// Translating a form field: long text is split into chunks, translated a few at
// a time, joined and, for rich text, sanitized. Pure and browser-safe: the
// translator is passed in (see use-translate-field.ts for the real one), and
// nothing here touches form state or toasts.
import { chunkRichText, sanitizeRichText } from "./rich-text";
import { chunkText } from "./text-chunks";

export type Lang = "ro" | "en" | "fr";
export type Translator = (text: string, target: Lang) => Promise<{ text: string }>;

// A single request covering a long field can outlast a serverless function's
// time limit, so it goes as several; three at a time keeps well inside the
// per-user translate rate limit.
const WORKERS = 3;

/**
 * Translates `text` into `target`. On the first failed chunk no new chunk is
 * sent (each is billed) and the returned promise rejects with that error.
 */
export async function translateField(
  translate: Translator,
  text: string,
  target: Lang,
  { rich }: { rich: boolean },
): Promise<string> {
  const finish = (translated: string) => (rich ? sanitizeRichText(translated) : translated);
  const chunks = rich ? chunkRichText(text) : chunkText(text);
  if (chunks.length <= 1) return finish((await translate(text, target)).text);

  const results: string[] = new Array(chunks.length);
  let next = 0;
  let failure: { error: unknown } | null = null;
  async function worker() {
    while (!failure && next < chunks.length) {
      const i = next++;
      try {
        results[i] = (await translate(chunks[i], target)).text;
      } catch (error) {
        failure ??= { error };
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(WORKERS, chunks.length) }, worker));
  if (failure) throw (failure as { error: unknown }).error;
  return finish(results.join("\n\n"));
}

export type FillField = { name: string; rich: boolean };

export type FillResult = {
  /** The translated fields, to write into the form. */
  results: { field: string; text: string }[];
  /** Fields that could not be translated; the others still were. */
  errors: { field: string; message: string | undefined }[];
  filled: number;
  /** Fields with nothing to translate from. */
  skipped: number;
};

/**
 * Fills one language of several fields. Each field is translated from its
 * Romanian text, else from the other language that is not `target`.
 */
export async function fillLanguage(
  translate: Translator,
  {
    fields,
    read,
    target,
  }: {
    fields: FillField[];
    read: (field: string, lang: Lang) => string;
    target: "en" | "fr";
  },
): Promise<FillResult> {
  const otherLang: Lang = target === "fr" ? "en" : "fr";
  const out: FillResult = { results: [], errors: [], filled: 0, skipped: 0 };
  for (const { name, rich } of fields) {
    const text = read(name, "ro").trim() || read(name, otherLang).trim();
    if (!text) {
      out.skipped++;
      continue;
    }
    try {
      out.results.push({
        field: name,
        text: await translateField(translate, text, target, { rich }),
      });
      out.filled++;
    } catch (error) {
      out.errors.push({ field: name, message: (error as Error | undefined)?.message });
    }
  }
  return out;
}
