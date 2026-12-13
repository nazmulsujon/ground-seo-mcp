const SCRIPTS: Array<[string, RegExp]> = [
  ['Arabic', /\p{Script=Arabic}/gu],
  ['Latin', /\p{Script=Latin}/gu],
  ['Bengali', /\p{Script=Bengali}/gu],
  ['Cyrillic', /\p{Script=Cyrillic}/gu],
  ['Devanagari', /\p{Script=Devanagari}/gu],
  ['Han', /\p{Script=Han}/gu],
];

/** The script most letters are written in, or undefined when there are too few to say. */
export function dominantScript(text: string): string | undefined {
  const counts = SCRIPTS.map(([name, pattern]) => [name, text.match(pattern)?.length ?? 0] as const);
  const [best] = [...counts].sort((a, b) => b[1] - a[1]);
  const total = counts.reduce((sum, c) => sum + c[1], 0);
  return best && total >= 8 && best[1] / total > 0.6 ? best[0] : undefined;
}
