// Verifies that every rule's source page still exists. Needs the network; run before a release.
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../src/rules.ts', import.meta.url), 'utf8');
const base = { S: 'https://developers.google.com/search/docs', C: 'https://developers.google.com/crawling/docs' };
const urls = new Set([...source.matchAll(/`\$\{([SC])\}\/([a-z0-9/-]+)`/g)].map((m) => `${base[m[1]]}/${m[2]}`));
let bad = 0;
for (const url of urls) {
  const response = await fetch(`${url}?hl=en`, { redirect: 'manual' });
  if (response.status !== 200) {
    bad++;
    console.log(response.status, url, response.headers.get('location') ?? '');
  }
}
console.log(`${urls.size} sources checked, ${bad} not 200`);
// Exit at once: kept-alive connections would otherwise hold the process open.
process.exit(bad ? 1 : 0);
