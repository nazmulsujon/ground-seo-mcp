import { readSitemaps } from './crawl.ts';
import { add, newReport, type Report } from './findings.ts';
import { fetchUrl, parseUrl, type Fetched } from './net.ts';
import { analyzePage, loadRobots, sameUrl, type PageData } from './page.ts';
import { blockedBy } from './robots.ts';

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

export function shingles(text: string): Set<string> {
  const words = text.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  const set = new Set<string>();
  for (let i = 0; i + 5 <= words.length; i++) set.add(words.slice(i, i + 5).join(' '));
  return set;
}

export function similarity(a: Set<string>, b: Set<string>): number {
  if (!a.size || !b.size) return 0;
  let shared = 0;
  for (const item of a) if (b.has(item)) shared++;
  return shared / (a.size + b.size - shared);
}

export function comparePages(pages: PageData[], report: Report): void {
  for (const [field, rule] of [['title', 'title-duplicate'], ['description', 'description-duplicate']] as const) {
    const groups = new Map<string, string[]>();
    for (const page of pages) {
      if (page[field]) groups.set(page[field], [...(groups.get(page[field]) ?? []), page.url]);
    }
    for (const urls of groups.values()) if (urls.length > 1) add(report, rule, report.target, urls.slice(0, 5).join(', '));
  }

  const sets = pages.map((p) => shingles(p.text));
  const pairs: Array<[number, string]> = [];
  for (let i = 0; i < pages.length; i++) {
    for (let j = i + 1; j < pages.length; j++) {
      const score = similarity(sets[i]!, sets[j]!);
      if (score >= 0.6) pairs.push([score, `${Math.round(score * 100)}% shared text: ${pages[i]!.url} | ${pages[j]!.url}`]);
    }
  }
  for (const [, detail] of pairs.sort((a, b) => b[0] - a[0]).slice(0, 15)) add(report, 'near-duplicate', report.target, detail);
}

export async function auditSite(
  input: string,
  limit = 25,
  inspect?: (response: Fetched, report: Report) => void,
): Promise<Report> {
  const start = await fetchUrl(parseUrl(input).href);
  const origin = new URL(start.url).origin;
  const report = newReport('Site audit', origin);
  const { robots } = await loadRobots(start.url);
  const sitemap = await readSitemaps(origin, robots.sitemaps, report);
  if (!sitemap.files.length) add(report, 'sitemap-missing', origin);

  const max = Math.min(Math.max(1, limit), 100);
  // Normalise first, so "https://site.example" and "https://site.example/" are one page.
  const listed = sitemap.urls.map((u) => (URL.canParse(u) ? new URL(u).href : u));
  const queue = [...new Set([start.url, ...listed])].filter((u) => {
    try {
      return new URL(u).origin === origin && !blockedBy(robots, u, 'groundseo');
    } catch {
      return false;
    }
  });
  const pages: PageData[] = [];
  let fetched = 0;
  const crawl = sitemap.urls.length === 0;
  const seen = new Set<string>();

  while (queue.length && fetched < max) {
    const url = queue.shift()!;
    if (seen.has(url)) continue;
    seen.add(url);
    try {
      const response = await fetchUrl(url);
      fetched++;
      if (response.hops.length && listed.includes(url)) add(report, 'sitemap-bad-urls', url, `redirects to ${response.url}`);
      const single = newReport('Page', response.url);
      const data = analyzePage(response, single, robots);
      report.findings.push(...single.findings.filter((f) => f.rule !== 'sitemap-missing'));
      inspect?.(response, report);
      if (response.status === 200 && !data.noindex && !pages.some((p) => sameUrl(p.url, data.url))) pages.push(data);
      // Without a sitemap, discover pages from links instead.
      if (crawl) queue.push(...data.links.filter((l) => new URL(l).origin === origin && !blockedBy(robots, l, 'groundseo')));
    } catch (error) {
      report.notes.push(`Could not fetch ${url}: ${(error as Error).message}`);
    }
    await pause(250);
  }

  comparePages(pages, report);
  report.facts['Pages audited'] = String(fetched);
  report.facts['URLs in sitemaps'] = String(sitemap.urls.length);
  report.notes.push('Only the server HTML was read; JavaScript was not run.');
  if (sitemap.urls.length > fetched) report.notes.push('This is a sample. Raise the limit (up to 100) to check more pages.');
  return report;
}
