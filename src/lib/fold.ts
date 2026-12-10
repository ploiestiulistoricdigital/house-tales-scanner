/**
 * The text with its accents removed and lowercased, for comparing and
 * searching ("Căsuța" -> "casuta"). Does not trim.
 */
export function fold(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}
