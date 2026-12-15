/**
 * Matching words in a passage to vocab_items headwords.
 * Kept deliberately simple: a token matches a headword if it equals it or a
 * regular inflection of it (plural, past, -ing). Irregular forms should be
 * added as their own headword.
 */

export function normaliseToken(token: string): string {
  return token.toLowerCase().replace(/[’']/g, "'").replace(/^'+|'+$/g, "");
}

/** Regular inflections of a single-word headword (lowercase). */
export function inflections(headword: string): string[] {
  const w = headword.toLowerCase().trim();
  const forms = new Set([w, `${w}s`, `${w}es`, `${w}ed`, `${w}d`, `${w}ing`]);
  if (w.endsWith("y")) {
    forms.add(`${w.slice(0, -1)}ies`);
    forms.add(`${w.slice(0, -1)}ied`);
  }
  if (w.endsWith("e")) forms.add(`${w.slice(0, -1)}ing`);
  return [...forms];
}

/** Builds a lookup from every accepted surface form to the vocab item key. */
export function buildVocabIndex<T extends { headword: string }>(items: T[]): Map<string, T> {
  const index = new Map<string, T>();
  // Exact headwords win over inflections of other headwords.
  for (const item of items) {
    for (const form of inflections(item.headword)) {
      if (!index.has(form)) index.set(form, item);
    }
  }
  for (const item of items) index.set(item.headword.toLowerCase(), item);
  return index;
}

/** Splits text into word and non-word runs, preserving everything. */
export function tokenize(text: string): { text: string; isWord: boolean }[] {
  const out: { text: string; isWord: boolean }[] = [];
  const re = /[\p{L}\p{M}]+(?:['’][\p{L}]+)*/gu;
  let last = 0;
  for (const m of text.matchAll(re)) {
    const i = m.index ?? 0;
    if (i > last) out.push({ text: text.slice(last, i), isWord: false });
    out.push({ text: m[0], isWord: true });
    last = i + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), isWord: false });
  return out;
}

/** Counts words in reading text, ignoring markdown syntax and editorial blockquotes. */
export function countWords(markdown: string): number {
  const text = markdown
    .split("\n")
    .filter((l) => !l.trimStart().startsWith(">"))
    .join("\n")
    .replace(/[#*_`[\]()]/g, " ");
  return (text.match(/[\p{L}\p{N}]+(?:['’.,-][\p{L}\p{N}]+)*/gu) ?? []).length;
}
