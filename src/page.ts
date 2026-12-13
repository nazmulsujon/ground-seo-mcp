import { load } from 'cheerio';
import { add, newReport, quote, type Report } from './findings.ts';
import { fetchUrl, type Fetched } from './net.ts';
import { blockedBy, parseRobots, type Robots } from './robots.ts';
import { checkJsonLd } from './schema.ts';
import { dominantScript } from './script.ts';

export interface PageData {
  url: string;
  title: string;
  description: string;
  text: string;
  noindex: boolean;
  alternates: Array<{ lang: string; href: string }>;
  links: string[];
}

const GENERIC_ANCHORS = new Set([
  'click here', 'here', 'read more', 'more', 'learn more', 'link', 'this page',
  'اضغط هنا', 'هنا', 'المزيد', 'اقرأ المزيد', 'للمزيد', 'إقرأ المزيد',
  'এখানে ক্লিক করুন', 'আরও পড়ুন', 'আরও', 'leer más', 'ver más', 'en savoir plus',
]);

const LANGUAGE = /^(x-default|[a-z]{2}(-[a-z]{4})?(-[a-z]{2})?)$/i;
const BAD_REGIONS = new Set(['uk', 'eu', 'un']);

const resolve = (href: string, base: string): string | undefined => {
  try {
    const url = new URL(href, base);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return undefined;
    url.hash = '';
    return url.href;
  } catch {
    return undefined;
  }
};

export const sameUrl = (a: string, b: string): boolean => {
  const normal = (value: string) => {
    try {
      return decodeURI(new URL(value).href);
    } catch {
      return value;
    }
  };
  return normal(a) === normal(b);
};

const words = (text: string): string[] => text.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];

export async function loadRobots(pageUrl: string): Promise<{ robots: Robots; status: number }> {
  const response = await fetchUrl(new URL('/robots.txt', pageUrl).href);
  const ok = response.status === 200;
  return { robots: parseRobots(ok ? response.body : ''), status: response.status };
}

/** Checks one fetched HTML page. Network-free, so it can be tested on fixtures. */
export function analyzePage(response: Fetched, report: Report, robots?: Robots): PageData {
  const url = response.url;
  const data: PageData = {
    url, title: '', description: '', text: '', noindex: false, alternates: [], links: [],
  };

  if (response.hops.length > 1) add(report, 'redirect-chain', url, response.hops.map((h) => `${h.status} ${h.url}`).join(' → '));
  if (response.hops.some((h) => h.status === 302 || h.status === 307)) add(report, 'redirect-temporary', url);
  if (response.status !== 200) {
    add(report, 'http-status', url, `status ${response.status}`);
    return data;
  }
  if (url.startsWith('http://') && !/\/\/(localhost|127\.0\.0\.1)/.test(url)) add(report, 'no-https', url);

  const type = String(response.headers['content-type'] ?? '');
  if (type && !type.includes('html')) {
    report.notes.push(`${url} is ${quote(type)}, not HTML; page checks were skipped.`);
    return data;
  }
  if (response.bytes > 2 * 1024 * 1024) add(report, 'page-too-large', url, `${(response.bytes / 1048576).toFixed(1)}MB`);

  const rule = robots && blockedBy(robots, url);
  if (rule) add(report, 'robots-blocked', url, quote(rule));

  const $ = load(response.body);
  const base = resolve($('base[href]').attr('href') ?? '', url) ?? url;

  const directives = [
    String(response.headers['x-robots-tag'] ?? ''),
    ...$('meta[name="robots" i], meta[name="googlebot" i]').map((_, el) => $(el).attr('content') ?? '').get(),
  ].join(',').toLowerCase();
  if (/\b(noindex|none)\b/.test(directives)) {
    data.noindex = true;
    add(report, 'noindex', url, quote(directives));
  }
  if (/\bnosnippet\b|max-snippet\s*:\s*0\b/.test(directives)) add(report, 'nosnippet', url);

  data.title = $('head title').first().text().replace(/\s+/g, ' ').trim();
  if (!data.title) add(report, 'title-missing', url);
  else {
    const counts = new Map<string, number>();
    for (const w of words(data.title)) if (w.length > 2) counts.set(w, (counts.get(w) ?? 0) + 1);
    if ([...counts.values()].some((n) => n >= 3)) add(report, 'title-stuffed', url, quote(data.title));
  }

  data.description = ($('meta[name="description" i]').first().attr('content') ?? '').trim();
  if (!data.description) add(report, 'description-missing', url);
  if ($('meta[name="keywords" i]').length) add(report, 'meta-keywords', url);
  if (!$('meta[name="viewport" i]').length) add(report, 'viewport-missing', url);

  const canonicals = $('link[rel~="canonical" i]').map((_, el) => $(el).attr('href') ?? '').get();
  const header = /<([^>]+)>\s*;\s*rel="?canonical"?/i.exec(String(response.headers['link'] ?? ''))?.[1];
  if (header) canonicals.push(header);
  if (!canonicals.length) add(report, 'canonical-missing', url);
  else {
    const absolute = canonicals.map((c) => resolve(c, base));
    const distinct = new Set(absolute);
    if (distinct.size > 1 || canonicals.some((c) => !/^https?:\/\//i.test(c) || c.includes('#'))) {
      add(report, 'canonical-conflict', url, canonicals.map((c) => quote(c)).join(', '));
    } else if (absolute[0] && !sameUrl(absolute[0], url)) {
      add(report, 'canonical-other', url, quote(absolute[0]));
    }
  }

  $('link[rel~="alternate" i][hreflang]').each((_, el) => {
    const lang = ($(el).attr('hreflang') ?? '').trim();
    const raw = ($(el).attr('href') ?? '').trim();
    const region = /-([a-z]{2})$/i.exec(lang)?.[1]?.toLowerCase();
    if (!LANGUAGE.test(lang) || (region && BAD_REGIONS.has(region))) {
      add(report, 'hreflang-invalid', url, `code ${quote(lang)}`);
    }
    if (!/^https?:\/\//i.test(raw)) add(report, 'hreflang-invalid', url, `URL ${quote(raw)} is not absolute`);
    const href = resolve(raw, base);
    if (href) data.alternates.push({ lang: lang.toLowerCase(), href });
  });
  if (data.alternates.length) {
    if (!data.alternates.some((a) => sameUrl(a.href, url))) add(report, 'hreflang-no-self', url);
    if (!data.alternates.some((a) => a.lang === 'x-default')) add(report, 'hreflang-no-default', url);
  }

  const blocks = $('script[type="application/ld+json" i]').map((_, el) => $(el).text()).get();
  const types = checkJsonLd(blocks, url, report);

  if (new URL(url).pathname === '/') {
    if (!$('link[rel~="icon" i]').length) add(report, 'favicon-missing', url);
    if (!types.includes('WebSite')) add(report, 'sitename-missing', url);
  }

  const weak: string[] = [];
  const empty = new Set<string>();
  const described = new Set<string>();
  const uncrawlable: string[] = [];
  $('a').each((_, el) => {
    const a = $(el);
    const href = a.attr('href');
    const label = (a.text().trim() || a.find('img[alt]').attr('alt') || a.attr('aria-label') || a.attr('title') || '')
      .replace(/\s+/g, ' ')
      .trim();
    if (href === undefined || /^\s*(javascript:|#?$)/i.test(href)) {
      if (label && (href !== undefined || a.attr('onclick'))) uncrawlable.push(label);
      return;
    }
    const target = resolve(href, base);
    if (!target) return;
    data.links.push(target);
    if (!label) empty.add(target);
    else if (GENERIC_ANCHORS.has(label.toLowerCase().replace(/[.…»›→←]+$/u, '').trim())) weak.push(`${quote(label)} → ${target}`);
    else described.add(target);
  });
  // An image link next to a text link to the same page (a card) is not a problem.
  for (const target of empty) if (!described.has(target)) weak.push(`empty text → ${target}`);
  if (uncrawlable.length) add(report, 'link-not-crawlable', url, `${uncrawlable.length}: ${uncrawlable.slice(0, 5).map((x) => quote(x, 60)).join(', ')}`);
  if (weak.length) add(report, 'anchor-weak', url, `${weak.length}: ${weak.slice(0, 5).join('; ')}`);

  const missingAlt = $('img:not([alt])').map((_, el) => $(el).attr('src') ?? $(el).attr('data-src') ?? '?').get();
  if (missingAlt.length) add(report, 'img-alt-missing', url, `${missingAlt.length}: ${missingAlt.slice(0, 5).map((x) => quote(x, 80)).join(', ')}`);

  const scripts = $('script[src], script:not([type])').length;
  const headings = $('h1').filter((_, el) => !!($(el).text().trim() || $(el).find('img[alt]').attr('alt'))).length;

  $('script, style, noscript, template, svg').remove();
  // Separate block elements so words from neighbouring blocks do not run together.
  $('p, div, li, h1, h2, h3, h4, h5, h6, td, th, br, a, span, button').after(' ');
  data.text = $('body').text().replace(/\s+/g, ' ').trim();
  const tokens = words(data.text);
  if (tokens.length < 50 && scripts) add(report, 'js-rendered', url, `${tokens.length} words in the server HTML`);
  if (!headings) add(report, 'h1-missing', url);
  const titleScript = dominantScript(data.title);
  const bodyScript = dominantScript(data.text);
  if (titleScript && bodyScript && titleScript !== bodyScript) {
    add(report, 'lang-title-mismatch', url, `title is ${titleScript}, text is ${bodyScript}`);
  }

  const grams = new Map<string, number>();
  for (let i = 0; i + 3 <= tokens.length; i++) {
    const gram = tokens.slice(i, i + 3).join(' ');
    grams.set(gram, (grams.get(gram) ?? 0) + 1);
  }
  const top = [...grams].sort((a, b) => b[1] - a[1])[0];
  if (top && top[1] >= 8 && (top[1] * 3) / tokens.length > 0.03) add(report, 'repeated-phrase', url, `${quote(top[0])} × ${top[1]}`);

  report.facts['Status'] ??= String(response.status);
  report.facts['Title'] ??= data.title ? quote(data.title) : '(none)';
  report.facts['Description'] ??= data.description ? quote(data.description, 300) : '(none)';
  report.facts['Words in server HTML'] ??= String(tokens.length);
  report.facts['Structured data types'] ??= types.join(', ') || '(none)';
  return data;
}

async function checkReturnLinks(data: PageData, report: Report): Promise<void> {
  const others = data.alternates.filter((a) => !sameUrl(a.href, data.url)).slice(0, 10);
  for (const href of new Set(others.map((a) => a.href))) {
    try {
      const response = await fetchUrl(href);
      const $ = load(response.body);
      const back = $('link[rel~="alternate" i][hreflang]')
        .map((_, el) => resolve($(el).attr('href') ?? '', response.url))
        .get()
        .some((target) => !!target && sameUrl(target, data.url));
      if (response.status !== 200 || !back) add(report, 'hreflang-no-return', data.url, `${href} (status ${response.status})`);
    } catch (error) {
      report.notes.push(`Could not check the alternate ${href}: ${(error as Error).message}`);
    }
  }
}

export async function auditPage(input: string): Promise<Report> {
  const response = await fetchUrl(input);
  const report = newReport('Page audit', response.url);
  if (response.hops.length) report.facts['Redirected from'] = response.requestedUrl;

  let robots: Robots | undefined;
  try {
    robots = (await loadRobots(response.url)).robots;
  } catch (error) {
    report.notes.push(`robots.txt could not be fetched: ${(error as Error).message}`);
  }
  const data = analyzePage(response, report, robots);
  await checkReturnLinks(data, report);
  report.notes.push('Only the server HTML was read; JavaScript was not run.');
  return report;
}
