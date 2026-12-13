import { load } from 'cheerio';
import { add, quote, render, type Report } from './findings.ts';
import { fetchUrl, type Fetched } from './net.ts';
import { similarity, shingles, auditSite } from './site.ts';

const GOOGLEBOT = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';
const PHONE_BROWSER =
  'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36';

/** Findings from the general checks that also matter for the spam policies. */
const RELATED = new Set(['title-stuffed', 'title-duplicate', 'repeated-phrase', 'near-duplicate', 'js-rendered', 'http-status']);

const INJECTED =
  /\b(viagra|cialis|online casino|casino bonus|slot gacor|judi online|situs togel|payday loans?|porn|escort service|replica watches)\b/i;
// Profile and share links that almost every site has.
const COMMON_HOSTS =
  /(^|\.)(facebook|instagram|youtube|twitter|x|linkedin|snapchat|tiktok|threads|pinterest|whatsapp|wa|t|google|g)\.(com|net|me|page)$|(^|\.)maps\.app\.goo\.gl$/;
const OFF_SCREEN = /(left|top|text-indent)\s*:\s*-\d{4,}|font-size\s*:\s*0(px|em|rem|%)?\s*(;|$)|opacity\s*:\s*0\s*(;|$)/i;
const HIDDEN = /display\s*:\s*none|visibility\s*:\s*hidden/i;

const words = (text: string): string[] => text.match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];

/** Network-free signals in one page's HTML. They point at things to read; they do not prove spam. */
export function spamSignals(response: Fetched, report: Report): void {
  if (response.status !== 200) return;
  const url = response.url;
  const host = new URL(url).hostname.replace(/^www\./, '');
  const $ = load(response.body);
  const external = (href: string): string | undefined => {
    try {
      const target = new URL(href, url);
      const other = target.hostname.replace(/^www\./, '');
      return target.protocol.startsWith('http') && other !== host ? other : undefined;
    } catch {
      return undefined;
    }
  };

  $('[style]').each((_, el) => {
    const element = $(el);
    const style = element.attr('style') ?? '';
    const text = element.text().replace(/\s+/g, ' ').trim();
    const offsite = element.find('a[href]').filter((_, a) => !!external($(a).attr('href') ?? '')).length;
    // display:none is normal for menus and tabs, so it counts only when it hides links to other sites.
    if ((OFF_SCREEN.test(style) && words(text).length > 10) || (HIDDEN.test(style) && offsite > 0)) {
      add(report, 'spam-hidden', url, `${quote(style, 60)} hides ${quote(text, 80)}${offsite ? ` (${offsite} outside links)` : ''}`);
    }
  });

  const domains = new Set<string>();
  $('a[href]').each((_, a) => {
    const domain = external($(a).attr('href') ?? '');
    if (domain && !COMMON_HOSTS.test(domain) && !/\b(nofollow|sponsored|ugc)\b/i.test($(a).attr('rel') ?? '')) domains.add(domain);
  });
  if (domains.size) add(report, 'spam-outbound', url, [...domains].slice(0, 12).join(', '));

  $('script, style, noscript, template, svg').remove();
  $('p, div, li, h1, h2, h3, h4, h5, h6, td, th, br, a, span').after(' ');
  const text = $('body').text().replace(/\s+/g, ' ');
  const injected = INJECTED.exec(`${$('title').text()} ${text}`);
  if (injected) add(report, 'spam-injected', url, quote(injected[0]));

  // One number repeated on buttons is normal; many different numbers on a page read as a list.
  const phones = new Set((text.match(/\+?\d[\d ()-]{7,}\d/g) ?? []).map((m) => m.replace(/\D/g, '').slice(-9)).filter((d) => d.length === 9));
  if (phones.size >= 6) add(report, 'spam-stuffing', url, `${phones.size} different phone numbers on one page`);

  $('p, li, div').each((_, el) => {
    const element = $(el);
    if (element.children('p, div, ul, ol, li').length) return;
    const parts = element.text().split(/[,،|•·]/).map((p) => p.trim()).filter(Boolean);
    if (parts.length >= 15 && parts.every((p) => words(p).length <= 4)) {
      add(report, 'spam-stuffing', url, `list of ${parts.length} short terms: ${quote(element.text(), 100)}`);
    }
  });
}

/** Fetches the page as a crawler and as a phone, and compares with the plain request. */
async function compareVisitors(plain: Fetched, report: Report): Promise<void> {
  const visible = (response: Fetched) => {
    const $ = load(response.body);
    $('script, style, noscript, template, svg').remove();
    return shingles($('body').text());
  };
  const base = visible(plain);
  for (const [name, agent] of [['Googlebot user agent', GOOGLEBOT], ['phone browser', PHONE_BROWSER]] as const) {
    try {
      const other = await fetchUrl(plain.requestedUrl, { headers: { 'user-agent': agent } });
      const share = similarity(base, visible(other));
      if (new URL(other.url).hostname !== new URL(plain.url).hostname) {
        add(report, 'spam-redirect', plain.url, `${name} is sent to ${other.url}`);
      } else if (other.status !== plain.status) {
        report.notes.push(`The ${name} request got status ${other.status} (a firewall may block it).`);
      } else if (base.size > 30 && share < 0.5) {
        add(report, 'spam-cloaking', plain.url, `${name}: only ${Math.round(share * 100)}% of the text is shared`);
      }
    } catch (error) {
      report.notes.push(`The ${name} comparison failed: ${(error as Error).message}`);
    }
  }
}

export async function checkSpam(input: string, limit = 25): Promise<string> {
  const report = await auditSite(input, limit, spamSignals);
  report.title = 'Spam policy check';
  report.findings = report.findings.filter((f) => f.rule.startsWith('spam-') || RELATED.has(f.rule));
  await compareVisitors(await fetchUrl(input), report);
  report.notes.push(
    'Signals only: no tool can decide that a page breaks a spam policy. Read each one.',
    'Not checked here: links pointing to the site, bought or scaled content, expired domain history, third-party sections, script behaviour. See Search Console > Manual actions.',
  );
  return render(report);
}
