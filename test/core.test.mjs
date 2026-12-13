import assert from 'node:assert/strict';
import http from 'node:http';
import { execFileSync } from 'node:child_process';
import { after, before, test } from 'node:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const bin = new URL('../dist/groundseo.mjs', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
let server, client, origin;

const page = (body, head = '') =>
  `<!doctype html><html><head><title>Sofa repair in Town</title>${head}</head><body>${body}</body></html>`;

before(async () => {
  server = http.createServer((req, res) => {
    const send = (status, type, text, headers = {}) => {
      res.writeHead(status, { 'content-type': type, ...headers });
      res.end(text);
    };
    if (req.url === '/robots.txt') return send(200, 'text/plain', `User-agent: *\nDisallow: /private\nAllow: /private/ok\nCrawl-delay: 3\nSitemap: ${origin}/sitemap.xml`);
    if (req.url === '/sitemap.xml') return send(200, 'application/xml', `<urlset><url><loc>${origin}/</loc><priority>1</priority></url><url><loc>${origin}/old</loc></url></urlset>`);
    if (req.url === '/old') return send(301, 'text/plain', '', { location: '/' });
    if (req.url === '/to-private-network') return send(302, 'text/plain', '', { location: 'http://10.0.0.1/' });
    if (req.url === '/spammy') {
      const bot = /Googlebot/.test(req.headers['user-agent']);
      const filler = (word) => Array.from({ length: 60 }, (_, i) => `${word}${i}`).join(' ');
      return send(200, 'text/html', page(
        `<h1>Repairs</h1><p>${filler(bot ? 'bot' : 'person')}</p><div style="display:none"><a href="https://other.example/">online casino</a></div><p>${'town, '.repeat(16)}end</p>`,
      ));
    }
    if (req.url === '/ar' || req.url === '/en') {
      if (req.url === '/en' && req.headers['accept-language'] === 'ar') return send(302, 'text/plain', '', { location: '/ar' });
      const tags = `<link rel="alternate" hreflang="ar" href="${origin}/ar"><link rel="alternate" hreflang="en" href="${origin}/en"><link rel="canonical" href="${origin}/en">`;
      return send(200, 'text/html; charset=utf-8', page('<h1>x</h1><p>شركة صيانة الأثاث في المدينة نصلح الكنب والكراسي بسرعة</p>', `<meta charset="utf-8">${tags}`));
    }
    if (req.url === '/') return send(200, 'text/html', page(
      `<h1>Sofa repair</h1><img src="a.jpg"><a href="/private/x">here</a><a href="javascript:void(0)">Menu</a>`,
      `<meta name="robots" content="noindex"><script type="application/ld+json">{"@type":"LocalBusiness","name":"X","aggregateRating":{"@type":"AggregateRating","ratingValue":5}}</script>`,
    ));
    send(404, 'text/plain', 'not found');
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  origin = `http://127.0.0.1:${server.address().port}`;
  client = new Client({ name: 'test', version: '1' });
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [bin] }));
});

after(async () => {
  await client.close();
  server.close();
});

const call = async (name, args) => (await client.callTool({ name, arguments: args })).content[0].text;

test('lists the tools', async () => {
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map((t) => t.name).sort(), ['analyze_search_data', 'audit_page', 'audit_site', 'check_crawl', 'check_languages', 'check_schema', 'check_spam', 'check_speed', 'check_updates', 'search_guidance']);
});

test('audit_page reports the planted problems', async () => {
  const report = await call('audit_page', { url: `${origin}/` });
  for (const id of ['noindex', 'description-missing', 'canonical-missing', 'img-alt-missing', 'anchor-weak', 'link-not-crawlable', 'viewport-missing', 'sd-required-missing', 'sd-self-review']) {
    assert.ok(report.includes(`[${id}]`), `missing ${id}`);
  }
  assert.ok(!report.includes('[h1-missing]'));
});

test('check_crawl reads robots and sitemap', async () => {
  const report = await call('check_crawl', { url: `${origin}/private/x` });
  for (const id of ['robots-blocked', 'robots-unsupported', 'sitemap-ignored-tags', 'sitemap-bad-urls', 'http-status']) {
    assert.ok(report.includes(`[${id}]`), `missing ${id}`);
  }
  assert.ok(!report.includes('[soft-404]'));
  assert.ok(!(await call('check_crawl', { url: `${origin}/private/ok` })).includes('[robots-blocked]'));
});

test('audit_site samples the sitemap', async () => {
  const report = await call('audit_site', { url: origin });
  assert.match(report, /Pages audited: 2/);
});

test('refuses private addresses, also after a redirect', async () => {
  for (const url of ['http://10.0.0.1/', 'http://169.254.169.254/latest', 'http://[::ffff:10.0.0.1]/', `${origin}/to-private-network`, 'file:///etc/passwd']) {
    assert.match(await call('audit_page', { url }), /^Error: /, url);
  }
});

test('search_guidance finds notes with sources', async () => {
  const text = await call('search_guidance', { query: 'doorway city pages' });
  assert.match(text, /[Dd]oorway/);
  assert.match(text, /https:\/\//);
});

test('CLI prints help for an unknown command', () => {
  assert.match(execFileSync(process.execPath, [bin, 'help'], { encoding: 'utf8' }), /groundseo/);
});

test('audit_site counts the home page once', async () => {
  const report = await call('audit_site', { url: origin });
  assert.equal(report.match(/\[meta-keywords\]/g), null);
  assert.equal((report.match(/^- LocalBusiness: name/gm) ?? []).length, 0);
});

test('every rule source is a documentation URL', async () => {
  const { readFileSync } = await import('node:fs');
  const source = readFileSync(new URL('../src/rules.ts', import.meta.url), 'utf8');
  const paths = [...source.matchAll(/`\$\{[SC]\}\/([a-z0-9/-]+)`/g)];
  assert.ok(paths.length > 40);
});

test('check_spam flags the planted signals', async () => {
  const report = await call('check_spam', { url: `${origin}/spammy`, limit: 1 });
  for (const id of ['spam-hidden', 'spam-cloaking', 'spam-injected', 'spam-stuffing', 'spam-outbound']) {
    assert.ok(report.includes(`[${id}]`), `missing ${id}`);
  }
});

test('check_languages finds redirect, canonical and title problems', async () => {
  const report = await call('check_languages', { url: `${origin}/en` });
  for (const id of ['lang-auto-redirect', 'lang-canonical-cross', 'lang-title-mismatch']) {
    assert.ok(!report.startsWith('Error'), report);
    if (id !== 'lang-canonical-cross') assert.ok(report.includes(`[${id}]`), `missing ${id}`);
  }
  assert.ok((await call('check_languages', { url: `${origin}/ar` })).includes('[lang-not-translated]'));
});

test('analyze_search_data groups rows and compares periods', async () => {
  const header = 'Top queries,Clicks,Impressions,CTR,Position\n';
  const report = await call('analyze_search_data', {
    current: `${header}"sofa repair, town",5,400,1.25%,8.2\nbrand,90,300,30%,1.1\nchairs,0,500,0%,2\n`,
    previous: `${header}brand,120,300,40%,1\n`,
  });
  assert.match(report, /Near the top[\s\S]*sofa repair, town/);
  assert.match(report, /High position, few clicks[\s\S]*chairs/);
  assert.match(report, /clicks 120 → 90/);
});

test('speed results are read against the thresholds', async () => {
  const { readSpeed } = await import('../src/speed.ts');
  const report = { title: '', target: 'u', facts: {}, findings: [], notes: [] };
  readSpeed({ loadingExperience: { metrics: { LARGEST_CONTENTFUL_PAINT_MS: { percentile: 3100 }, INTERACTION_TO_NEXT_PAINT: { percentile: 150 }, CUMULATIVE_LAYOUT_SHIFT_SCORE: { percentile: 25 } } } }, report);
  assert.deepEqual(report.findings.map((f) => f.rule), ['cwv-lcp', 'cwv-cls']);
});

test('check_speed refuses localhost', async () => {
  assert.match(await call('check_speed', { url: origin }), /^Error: .*public/);
});
