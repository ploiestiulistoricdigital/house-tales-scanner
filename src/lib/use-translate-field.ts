// The forms' way in to translate-field.ts: it binds the module to the real
// `translateText` server function.
import { useCallback } from "react";
import { useServerFn } from "@tanstack/react-start";
import { translateText } from "@/lib/translate.functions";
import {
  fillLanguage as fill,
  translateField as translate,
  type FillField,
  type Lang,
  type Translator,
} from "@/lib/translate-field";

export function useTranslateField() {
  const server = useServerFn(translateText);
  const translator = useCallback<Translator>(
    (text, target) => server({ data: { text, target } }),
    [server],
  );
  return {
    translateField: (text: string, target: Lang, options: { rich: boolean }) =>
      translate(translator, text, target, options),
    fillLanguage: (options: {
      fields: FillField[];
      read: (field: string, lang: Lang) => string;
      target: "en" | "fr";
    }) => fill(translator, options),
  };
}
