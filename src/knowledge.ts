import { readdirSync, readFileSync } from 'node:fs';
import { RULES } from './rules.ts';

interface Entry {
  heading: string;
  body: string;
}

// Works both from src/ and from the bundled dist/ file: knowledge/ is one level up in both cases.
const directory = new URL('../knowledge/', import.meta.url);

function entries(): Entry[] {
  const list: Entry[] = Object.entries(RULES).map(([id, r]) => ({
    heading: `Rule ${id} [${r.level}]: ${r.title}`,
    body: `${r.why}\nFix: ${r.fix}\nSource: ${r.source}`,
  }));
  for (const file of readdirSync(directory).filter((f) => f.endsWith('.md'))) {
    const text = readFileSync(new URL(file, directory), 'utf8');
    const title = /^# (.+)$/m.exec(text)?.[1] ?? file;
    // Carry each file's "base URL" lines, which its sections abbreviate.
    const preamble = text.split(/^## /m)[0]!.split('\n').filter((l) => l.includes('http')).join('\n');
    for (const section of text.split(/^## /m).slice(1)) {
      const [heading, ...rest] = section.split('\n');
      list.push({ heading: `${title} › ${heading}`, body: `${preamble}\n${rest.join('\n')}`.trim() });
    }
  }
  return list;
}

export function searchGuidance(query: string, limit = 4): string {
  const terms = [...new Set(query.toLowerCase().match(/[\p{L}\p{M}\p{N}]{2,}/gu) ?? [])];
  const scored = entries()
    .map((entry) => {
      const heading = entry.heading.toLowerCase();
      const body = entry.body.toLowerCase();
      let score = 0;
      for (const term of terms) {
        if (heading.includes(term)) score += 8;
        score += Math.min(5, body.split(term).length - 1);
      }
      const covered = terms.filter((term) => heading.includes(term) || body.includes(term)).length;
      return { entry, score: score * covered };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.min(Math.max(1, limit), 10));

  if (!scored.length) return `No guidance matched "${query}". Try other words (English works best).`;
  return [
    'Notes on the documentation in our own words. Tags: REQ requirement, REC recommendation, MYTH, FACT. Open the source before relying on a detail.',
    ...scored.map((x) => `## ${x.entry.heading}\n${x.entry.body}`),
  ].join('\n\n');
}
