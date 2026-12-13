// Finds changes in the documentation groundseo is based on, and writes a Markdown report.
//
//   node scripts/watch-docs.mjs [report.md]   compare with docs/watched-pages.json
//   node scripts/watch-docs.mjs --accept      after reviewing the changes: record the current dates
//
// It only reports. A person (or an agent with a person) reads the changed pages and updates the rules.
import { readFileSync, writeFileSync } from 'node:fs';

const ORIGIN = 'https://developers.google.com';
const root = new URL('../', import.meta.url);
const stateFile = new URL('docs/watched-pages.json', root);
const state = JSON.parse(readFileSync(stateFile, 'utf8'));
const rules = readFileSync(new URL('src/rules.ts', root), 'utf8');

const bases = { S: '/search/docs', C: '/crawling/docs' };
const rulesByPath = new Map();
for (const [, id, base, rest] of rules.matchAll(/'([a-z0-9-]+)': rule\([\s\S]*?`\$\{([SC])\}\/([a-z0-9/-]+)`/g)) {
  const path = `${bases[base]}/${rest}`;
  rulesByPath.set(path, [...(rulesByPath.get(path) ?? []), id]);
}

async function get(url) {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
      if (response.status < 500 && response.status !== 429) return response;
      if (attempt === 3) return response;
    } catch (error) {
      if (attempt === 3) throw error;
    }
    await new Promise((done) => setTimeout(done, attempt * 2000));
  }
}

const changed = [];
const gone = [];
const failed = [];
const linked = new Set();
const current = {};

async function check(path) {
  try {
    const response = await get(`${ORIGIN}${path}?hl=en`);
    const finalPath = new URL(response.url).pathname.replace(/\/$/, '');
    if (response.status === 404) return gone.push(`${path} (404)`);
    if (!response.ok) return failed.push(`${path} (status ${response.status})`);
    if (finalPath !== path) return gone.push(`${path} now redirects to ${finalPath}`);
    const html = await response.text();
    const date = /Last updated (\d{4}-\d{2}-\d{2})/.exec(html)?.[1] ?? null;
    current[path] = date;
    for (const [, link] of html.matchAll(/href="(?:https:\/\/developers\.google\.com)?(\/(?:search|crawling)\/docs\/[a-z0-9/_-]+)/g)) {
      linked.add(link.replace(/\/$/, ''));
    }
    if (date && date !== state.pages[path]) changed.push({ path, was: state.pages[path], now: date });
  } catch (error) {
    failed.push(`${path} (${error.message})`);
  }
}

const queue = Object.keys(state.pages);
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (queue.length) await check(queue.shift());
  }),
);

if (process.argv[2] === '--accept') {
  for (const [path, date] of Object.entries(current)) state.pages[path] = date;
  for (const entry of gone) delete state.pages[entry.split(' ')[0]];
  // New pages are recorded only after someone adds them to the list by hand.
  state.checked = new Date().toISOString().slice(0, 10);
  state.pages = Object.fromEntries(Object.entries(state.pages).sort());
  writeFileSync(stateFile, `${JSON.stringify(state, null, 2)}\n`);
  console.log(`Recorded ${Object.keys(state.pages).length} pages.`);
  process.exit(0);
}

// Old links that redirect, image files and broken links are not new pages.
const added = [];
for (const path of [...linked].filter((p) => !(p in state.pages) && !p.includes('/docs/images/')).sort()) {
  try {
    const response = await get(`${ORIGIN}${path}?hl=en`);
    if (response.ok && new URL(response.url).pathname.replace(/\/$/, '') === path) added.push(path);
  } catch (error) {
    failed.push(`${path} (${error.message})`);
  }
}

const updates = [];
try {
  const incidents = await (await get('https://status.search.google.com/incidents.json')).json();
  for (const i of incidents) {
    const touched = (i.modified ?? i.begin ?? '').slice(0, 10);
    if (i.service_name === 'Ranking' && touched > state.checked) updates.push(`- ${i.external_desc} (changed ${touched})`);
  }
} catch (error) {
  failed.push(`status dashboard (${error.message})`);
}

const lines = [`Changes since ${state.checked}.`];
if (changed.length) {
  lines.push('', '## Pages with a new "Last updated" date');
  for (const c of changed.sort((a, b) => a.path.localeCompare(b.path))) {
    const affected = rulesByPath.get(c.path);
    lines.push(`- [ ] ${ORIGIN}${c.path} — ${c.was ?? 'no date'} → ${c.now}${affected ? ` — rules: ${affected.join(', ')}` : ''}`);
  }
}
if (added.length) lines.push('', '## Pages we have not read', ...added.map((p) => `- [ ] ${ORIGIN}${p}`));
if (gone.length) lines.push('', '## Removed or moved', ...gone.sort().map((p) => `- [ ] ${p}`));
if (updates.length) lines.push('', '## Ranking updates', ...updates);

const found = changed.length + added.length + gone.length + updates.length;
if (found) {
  lines.push(
    '',
    '## To do',
    'Read each page, update `src/rules.ts`, `knowledge/` and skills, bump `DOCS_READ` and `CHANGELOG.md`, then run `node scripts/watch-docs.mjs --accept`.',
  );
}
if (failed.length) lines.push('', '## Could not check', ...failed.map((f) => `- ${f}`));

const report = found ? `${lines.join('\n')}\n` : '';
if (process.argv[2]) writeFileSync(process.argv[2], report);
console.log(report || `No changes since ${state.checked}.`);
if (failed.length) console.error(`${failed.length} could not be checked.`);
// Fail the job when most pages could not be read, so silence never looks like "no changes".
process.exit(failed.length > Object.keys(state.pages).length / 4 ? 1 : 0);
