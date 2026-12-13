import { add, newReport, quote, render, type Report } from './findings.ts';
import { fetchUrl, parseUrl } from './net.ts';
import type { RuleId } from './rules.ts';

const ENDPOINT = 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed';
export type Strategy = 'mobile' | 'desktop';

interface Metric {
  percentile?: number;
  category?: string;
}

interface Experience {
  metrics?: Record<string, Metric>;
  origin_fallback?: boolean;
}

export interface PageSpeed {
  loadingExperience?: Experience;
  originLoadingExperience?: Experience;
  lighthouseResult?: {
    audits?: Record<string, { title?: string; displayValue?: string; score?: number | null; details?: { overallSavingsMs?: number } }>;
  };
}

// Thresholds published for Core Web Vitals.
const VITALS: Array<[string, string, RuleId, number, (v: number) => string]> = [
  ['LARGEST_CONTENTFUL_PAINT_MS', 'LCP', 'cwv-lcp', 2500, (v) => `${(v / 1000).toFixed(1)} s`],
  ['INTERACTION_TO_NEXT_PAINT', 'INP', 'cwv-inp', 200, (v) => `${v} ms`],
  // The API reports layout shift multiplied by 100.
  ['CUMULATIVE_LAYOUT_SHIFT_SCORE', 'CLS', 'cwv-cls', 10, (v) => (v / 100).toFixed(2)],
];

export function readSpeed(data: PageSpeed, report: Report): void {
  const page = data.loadingExperience;
  const field = page?.metrics && Object.keys(page.metrics).length ? page : data.originLoadingExperience;
  const metrics = field?.metrics ?? {};
  const wholeSite = field !== page || field?.origin_fallback;

  for (const [key, name, rule, limit, format] of VITALS) {
    const value = metrics[key]?.percentile;
    if (value === undefined) continue;
    report.facts[`${name} (real users)`] = `${format(value)}, good is ${format(limit)} or less`;
    if (value > limit) add(report, rule, report.target, `${format(value)}${wholeSite ? ' (whole site)' : ''}`);
  }
  if (!Object.keys(metrics).length) {
    report.notes.push('No real-user data: the page and site have too little Chrome traffic. Lab values below do not show what ranking sees.');
  } else if (wholeSite) {
    report.notes.push('Real-user values are for the whole site, not this page.');
  }

  const audits = data.lighthouseResult?.audits ?? {};
  for (const id of ['largest-contentful-paint', 'total-blocking-time', 'cumulative-layout-shift']) {
    const audit = audits[id];
    if (audit?.displayValue) report.facts[`Lab: ${audit.title}`] = audit.displayValue;
  }
  const slow = Object.values(audits)
    .filter((a) => (a.details?.overallSavingsMs ?? 0) >= 100 || (a.score !== null && a.score !== undefined && a.score < 0.5))
    .sort((a, b) => (b.details?.overallSavingsMs ?? 0) - (a.details?.overallSavingsMs ?? 0))
    .slice(0, 10);
  for (const audit of slow) {
    add(report, 'speed-lab', report.target, `${quote(audit.title ?? '', 100)}${audit.displayValue ? ` ${quote(audit.displayValue, 60)}` : ''}`);
  }
}

export async function checkSpeed(input: string, strategy: Strategy = 'mobile'): Promise<string> {
  const target = parseUrl(input);
  if (/^(localhost|127\.|\[::1\]|.*\.localhost$)/.test(target.hostname)) {
    throw new Error('PageSpeed Insights can only test public URLs, not localhost.');
  }
  const key = process.env['PAGESPEED_API_KEY'] ?? process.env['GOOGLE_API_KEY'];
  const query = new URLSearchParams({ url: target.href, strategy, category: 'performance', ...(key && { key }) });
  const response = await fetchUrl(`${ENDPOINT}?${query}`, { timeoutMs: 100_000 });
  if (response.status !== 200) {
    const message = /"message":\s*"([^"]{0,200})/.exec(response.body)?.[1] ?? '';
    const hint = key
      ? ''
      : ' Set PAGESPEED_API_KEY (free: https://developers.google.com/speed/docs/insights/v5/get-started) in the server environment.';
    throw new Error(`PageSpeed Insights answered ${response.status}. ${message}${hint}`);
  }
  const report = newReport(`Speed check (${strategy})`, target.href);
  readSpeed(JSON.parse(response.body) as PageSpeed, report);
  report.notes.push('Real-user values are the 75th percentile over the last 28 days, so a fix takes weeks to show.');
  return render(report);
}
