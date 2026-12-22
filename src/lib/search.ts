/** True when every word you typed appears somewhere in the given texts. Capitals and commas don't matter. */
export function matches(query: string, texts: (string | undefined)[]): boolean {
  const clean = (s: string) => s.toLowerCase().replace(/[,₹]/g, '');
  const hay = clean(texts.filter(Boolean).join(' '));
  return clean(query).split(/\s+/).filter(Boolean).every((w) => hay.includes(w));
}
