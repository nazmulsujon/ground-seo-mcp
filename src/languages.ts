import { load } from 'cheerio';
import { add, newReport, render, type Report } from './findings.ts';
import { fetchUrl, type Fetched } from './net.ts';
import { analyzePage, sameUrl } from './page.ts';
import { dominantScript } from './script.ts';
import { shingles, similarity } from './site.ts';

function read(response: Fetched) {
  const $ = load(response.body);
  const canonical = $('link[rel~="canonical" i]').attr('href');
  $('script, style, noscript, template, svg').remove();
  return { text: $('body').text(), canonical };
}

/** Checks a page together with its language versions. */
export async function checkLanguages(input: string): Promise<string> {
  const response = await fetchUrl(input);
  const report: Report = newReport('Language check', response.url);
  const single = newReport('Page', response.url);
  const data = analyzePage(response, single);
  report.findings.push(...single.findings.filter((f) => /^(hreflang|lang|http-status)/.test(f.rule)));

  const own = read(response);
  report.facts['Main script'] = dominantScript(own.text) ?? 'unknown';
  report.facts['hreflang versions'] = data.alternates.map((a) => a.lang).join(', ') || '(none)';

  // The same request with different browser languages should reach the same page.
  for (const language of ['ar', 'en']) {
    const other = await fetchUrl(input, { headers: { 'accept-language': language } });
    if (!sameUrl(other.url, response.url)) add(report, 'lang-auto-redirect', response.url, `Accept-Language ${language} ends at ${other.url}`);
  }

  const versions = new Map(data.alternates.filter((a) => !sameUrl(a.href, data.url)).map((a) => [a.href, a.lang]));
  for (const [href, lang] of [...versions].slice(0, 10)) {
    const other = await fetchUrl(href);
    if (other.status !== 200 || other.hops.length) {
      add(report, 'hreflang-invalid', report.target, `${lang}: ${href} does not answer 200 directly`);
      continue;
    }
    const version = read(other);
    const links = load(other.body)('link[rel~="alternate" i][hreflang]')
      .map((_, el) => el.attribs['href'] ?? '')
      .get();
    if (!links.some((l) => URL.canParse(l, other.url) && sameUrl(new URL(l, other.url).href, data.url))) {
      add(report, 'hreflang-no-return', report.target, href);
    }
    if (version.canonical && URL.canParse(version.canonical, other.url) && !sameUrl(new URL(version.canonical, other.url).href, other.url)) {
      add(report, 'lang-canonical-cross', href, `canonical is ${version.canonical}`);
    }
    const share = similarity(shingles(own.text), shingles(version.text));
    if (share > 0.6 && lang !== 'x-default') add(report, 'lang-not-translated', href, `${Math.round(share * 100)}% of the text matches this page`);
  }

  if (!data.alternates.length) report.notes.push('No hreflang in the HTML. It may be in the sitemap or HTTP headers, or the site has one language.');
  report.notes.push('Only the server HTML was read.');
  return render(report);
}
