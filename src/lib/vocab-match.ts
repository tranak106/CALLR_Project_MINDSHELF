/**
 * Matching single-word and multi-word concept headwords inside lesson subtitle text.
 * Supports regular inflections (plural, past, -ing) on single-word headwords and
 * case-insensitive phrase matching on multi-word concepts (e.g. "active retrieval").
 */

export function normaliseToken(token: string): string {
  return token.toLowerCase().replace(/[’']/g, "'").replace(/^'+|'+$/g, "");
}

/** Regular inflections of a single-word headword (lowercase). */
export function inflections(headword: string): string[] {
  const w = headword.toLowerCase().trim();
  if (/\s/.test(w)) return [w];
  const forms = new Set([w, `${w}s`, `${w}es`, `${w}ed`, `${w}d`, `${w}ing`]);
  if (w.endsWith("y")) {
    forms.add(`${w.slice(0, -1)}ies`);
    forms.add(`${w.slice(0, -1)}ied`);
  }
  if (w.endsWith("e")) forms.add(`${w.slice(0, -1)}ing`);
  return [...forms];
}

export interface TextSegment<T> {
  text: string;
  vocab?: T;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Splits a block of text into plain segments and matched vocab/concept spans.
 * Longer multi-word phrases are matched first so they win over shorter words.
 */
export function annotateTextWithVocab<T extends { headword: string }>(
  text: string,
  items: T[],
): TextSegment<T>[] {
  if (!text || items.length === 0) return [{ text }];

  const formToItem = new Map<string, T>();
  for (const item of items) {
    for (const form of inflections(item.headword)) {
      if (!formToItem.has(form)) formToItem.set(form, item);
    }
  }
  for (const item of items) {
    formToItem.set(item.headword.toLowerCase().trim(), item);
  }

  const patterns = [...formToItem.keys()]
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .map(escapeRegExp);

  if (patterns.length === 0) return [{ text }];

  const re = new RegExp(`(?<![\\p{L}\\p{N}])(${patterns.join("|")})(?![\\p{L}\\p{N}])`, "giu");
  const out: TextSegment<T>[] = [];
  let last = 0;

  for (const m of text.matchAll(re)) {
    const idx = m.index ?? 0;
    if (idx > last) out.push({ text: text.slice(last, idx) });
    const matched = m[0];
    const item = formToItem.get(matched.toLowerCase());
    out.push(item ? { text: matched, vocab: item } : { text: matched });
    last = idx + matched.length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}
