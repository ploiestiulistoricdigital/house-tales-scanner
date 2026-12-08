// Pure search over Personalities: their names and plain-text biographies.

export type Segment = { text: string; match: boolean };
export type SearchResult<P> = { item: P; fragment: Segment[] | null };

/** Characters kept before and after the match: it must show within two lines of a card. */
const BEFORE = 30;
const AFTER = 130;

const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();

type Word = { start: number; end: number; folded: string };

function words(text: string): Word[] {
  return Array.from(text.matchAll(/[\p{L}\p{M}\p{N}]+/gu), (m) => ({
    start: m.index,
    end: m.index + m[0].length,
    folded: fold(m[0]),
  }));
}

/** The text around `first`, cut at word edges, with every matching word marked. */
function fragmentAround(
  text: string,
  all: Word[],
  first: Word,
  matches: (w: Word) => boolean,
): Segment[] {
  const kept = all.filter((w) => w.start >= first.start - BEFORE && w.end <= first.start + AFTER);
  if (!kept.includes(first)) kept.push(first);
  const from = kept[0] === all[0] ? 0 : kept[0].start;
  const to = kept.at(-1) === all.at(-1) ? text.length : kept.at(-1)!.end;

  const segments: Segment[] = [];
  let done = from;
  for (const word of kept.filter(matches)) {
    segments.push({ text: text.slice(done, word.start), match: false });
    segments.push({ text: text.slice(word.start, word.end), match: true });
    done = word.end;
  }
  segments.push({ text: text.slice(done, to), match: false });
  if (from > 0) segments.unshift({ text: "…", match: false });
  if (to < text.length) segments.push({ text: "…", match: false });
  return segments.filter((s) => s.text);
}

/**
 * The Personalities where every word of the query begins some word of the name
 * or biography. Those whose name matches come first. A fragment is given when
 * the biography is needed to explain the match.
 */
export function searchPeople<P extends { name: string; text: string }>(
  people: P[],
  query: string,
): SearchResult<P>[] {
  const terms = words(query).map((w) => w.folded);
  if (!terms.length) return people.map((item) => ({ item, fragment: null }));

  const byName: SearchResult<P>[] = [];
  const byText: SearchResult<P>[] = [];
  for (const item of people) {
    const inName = words(item.name);
    const missing = terms.filter((term) => !inName.some((w) => w.folded.startsWith(term)));
    let fragment: Segment[] | null = null;
    if (missing.length) {
      const inText = words(item.text);
      if (!missing.every((term) => inText.some((w) => w.folded.startsWith(term)))) continue;
      const matches = (w: Word) => terms.some((term) => w.folded.startsWith(term));
      const first = inText.find((w) => missing.some((term) => w.folded.startsWith(term)))!;
      fragment = fragmentAround(item.text, inText, first, matches);
    }
    (missing.length < terms.length ? byName : byText).push({ item, fragment });
  }
  return [...byName, ...byText];
}
