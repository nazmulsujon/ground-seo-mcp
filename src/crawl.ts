import { load } from 'cheerio';
import { add, newReport, quote, type Report } from './findings.ts';
import { fetchUrl, parseUrl } from './net.ts';
import { blockedBy, parseRobots, type Robots } from './robots.ts';

export interface Sitemap {
  urls: string[];
  /** Sitemap files that were read. */
  files: string[];
}

/** Reads the declared sitemaps (or /sitemap.xml), following sitemap indexes. */
export async function readSitemaps(origin: string, declared: string[], report: Report): Promise<Sitemap> {
  const queue = declared.length ? [...declared] : [new URL('/sitemap.xml', origin).href];
  const result: Sitemap = { urls: [], files: [] };
  const seen = new Set<string>();
  let ignoredTags = false;
  while (queue.length && seen.size < 20) {
    const file = queue.shift()!;
    if (seen.has(file)) continue;
    seen.add(file);
    try {
      const response = await fetchUrl(file);
      if (response.status !== 200) {
        if (declared.length) add(report, 'sitemap-invalid', file, `status ${response.status}`);
        continue;
      }
      const $ = load(response.body, { xml: true });
      const children = $('sitemapindex > sitemap > loc').map((_, el) => $(el).text().trim()).get();
      const urls = $('urlset > url > loc').map((_, el) => $(el).text().trim()).get();
      if (!children.length && !urls.length) {
        add(report, 'sitemap-invalid', file, 'no <urlset> or <sitemapindex> entries');
        continue;
      }
      result.files.push(file);
      queue.push(...children);
      result.urls.push(...urls);
      if (urls.length > 50_000 || response.truncated) add(report, 'sitemap-invalid', file, `${urls.length} URLs: over the limit`);
      if (urls.some((u) => !/^https?:\/\//i.test(u))) add(report, 'sitemap-invalid', file, 'has relative URLs');
      ignoredTags ||= $('priority, changefreq').length > 0;
    } catch (error) {
      report.notes.push(`Sitemap ${file} could not be read: ${(error as Error).message}`);
    }
  }
  if (queue.length) report.notes.push(`${queue.length} more sitemap files were not read.`);
  if (ignoredTags) add(report, 'sitemap-ignored-tags', report.target);
  return result;
}

export async function checkCrawl(input: string): Promise<Report> {
  const target = parseUrl(input);
  const page = await fetchUrl(target.href);
  const report = newReport('Crawl check', page.url);
  const origin = new URL(page.url).origin;

  if (page.hops.length) report.facts['Redirects'] = [...page.hops.map((h) => `${h.status} ${h.url}`), page.url].join(' → ');
  if (page.hops.length > 1) add(report, 'redirect-chain', page.url);
  if (page.hops.some((h) => h.status === 302 || h.status === 307)) add(report, 'redirect-temporary', page.url);
  if (page.status !== 200) add(report, 'http-status', page.url, `status ${page.status}`);

  const robotsUrl = new URL('/robots.txt', origin).href;
  let robots: Robots = parseRobots('');
  const robotsResponse = await fetchUrl(robotsUrl);
  report.facts['robots.txt'] = `status ${robotsResponse.status}`;
  if (robotsResponse.status >= 500 || robotsResponse.status === 429) add(report, 'robots-unreachable', robotsUrl);
  if (robotsResponse.status === 200) {
    robots = parseRobots(robotsResponse.body);
    if (robots.ignored.length) add(report, 'robots-unsupported', robotsUrl, robots.ignored.slice(0, 5).map((l) => quote(l, 80)).join(', '));
  }
  const rule = blockedBy(robots, page.url);
  if (rule) add(report, 'robots-blocked', page.url, quote(rule));

  if (page.status === 200) {
    const $ = load(page.body);
    const resources = $('script[src], link[rel~="stylesheet" i][href]')
      .map((_, el) => $(el).attr('src') ?? $(el).attr('href') ?? '')
      .get();
    const blocked = resources.filter((r) => {
      try {
        const url = new URL(r, page.url);
        return url.origin === origin && !!blockedBy(robots, url.href);
      } catch {
        return false;
      }
    });
    if (blocked.length) add(report, 'resource-blocked', page.url, blocked.slice(0, 5).map((r) => quote(r, 100)).join(', '));
  }

  const sitemap = await readSitemaps(origin, robots.sitemaps, report);
  report.facts['Sitemap files'] = sitemap.files.join(', ') || '(none read)';
  report.facts['URLs in sitemaps'] = String(sitemap.urls.length);
  if (!sitemap.files.length) add(report, 'sitemap-missing', origin);

  const sample = sitemap.urls.filter((_, i) => i % Math.max(1, Math.floor(sitemap.urls.length / 10)) === 0).slice(0, 10);
  for (const url of sample) {
    try {
      const response = await fetchUrl(url);
      if (response.hops.length || response.status !== 200) {
        add(report, 'sitemap-bad-urls', url, `status ${response.hops[0]?.status ?? response.status}`);
      }
    } catch (error) {
      report.notes.push(`Could not fetch ${url}: ${(error as Error).message}`);
    }
  }
  if (sample.length) report.notes.push(`Checked ${sample.length} of ${sitemap.urls.length} sitemap URLs.`);

  const probe = new URL(`/groundseo-missing-${Date.now().toString(36)}`, origin).href;
  const missing = await fetchUrl(probe);
  if (missing.status === 200) add(report, 'soft-404', probe, `answered 200${missing.hops.length ? ` after redirecting to ${missing.url}` : ''}`);

  return report;
}
