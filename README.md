# groundseo

An SEO **MCP server** and a set of **agent skills** grounded in Google's published documentation.
Give your AI agent a URL: it gets a report where every finding has a rule, a strength and a source,
then fixes the problems in your code and checks again.

> Unofficial. Not affiliated with or endorsed by Google. No check can promise indexing or ranking.

## Why

- **Traceable.** Each finding links to the documentation page behind it.
- **Honest strength.** `required`, `recommended`, `check by hand` or `myth`. No invented 0–100 score.
- **Small.** Node 20+ only. No paid data, no browser download; only the speed check wants a free API key.
- **Any client.** It is a standard MCP server over stdio.
- **Multilingual pages.** Arabic, Bangla and other non-Latin text is handled in the checks.

## Install

Claude Code, as a plugin (server and skills):

```
/plugin marketplace add OWNER/groundseo
/plugin install groundseo@groundseo
```

Any other MCP client: clone the repository and add the server. The built file is committed, so
there is nothing to install.

```json
{
  "mcpServers": {
    "groundseo": { "command": "node", "args": ["/path/to/groundseo/dist/groundseo.mjs"] }
  }
}
```

Claude Code without the plugin:

```
claude mcp add groundseo -- node /path/to/groundseo/dist/groundseo.mjs
```

## Tools

| Tool | What it checks |
|---|---|
| `audit_page` | One URL: indexability, canonical, title, description, links, images, hreflang, structured data |
| `audit_site` | A sample from the sitemap: page problems, duplicates, near-duplicate pages |
| `check_spam` | Spam policy signals: hidden text, cloaking, redirects, hacked content, stuffing, outbound links, doorway-like pages |
| `check_crawl` | robots.txt, sitemaps, redirects, blocked resources, soft 404 |
| `check_schema` | A page's or a snippet's JSON-LD against the rich result rules |
| `check_speed` | Core Web Vitals and lab suggestions (PageSpeed Insights; set `PAGESPEED_API_KEY`) |
| `check_languages` | Language versions: hreflang, canonicals, redirects, untranslated text |
| `analyze_search_data` | Opportunities and losses in a Search Console export |
| `search_guidance` | Notes on what is required, recommended or a myth |
| `check_updates` | Ranking updates from the Search Status Dashboard |

## Skills

`page-audit` · `site-audit` · `crawl-fix` · `spam-check` · `page-speed` · `search-console` · `multilingual` · `schema-fix` · `local-seo` · `content-review` · `ai-search` · `google-updates`

In Claude Code, for example: `/groundseo:page-audit https://example.com/services`

## Command line

```
node dist/groundseo.mjs page https://example.com
node dist/groundseo.mjs site https://example.com 40
node dist/groundseo.mjs spam https://example.com
node dist/groundseo.mjs crawl https://example.com
node dist/groundseo.mjs schema https://example.com
node dist/groundseo.mjs speed https://example.com
node dist/groundseo.mjs languages https://example.com/ar
node dist/groundseo.mjs gsc queries.csv queries-before.csv
node dist/groundseo.mjs search "doorway pages"
node dist/groundseo.mjs updates
```

`localhost` URLs work, so you can check a site before deploying it.

## Limits

- Only the server HTML is read; JavaScript is not run.
- `audit_site` is a sample (25 pages by default, 100 at most).
- No ranking, keyword or backlink data. Search Console data is read from exports, not fetched.
- `check_speed` sends the URL to Google's PageSpeed Insights API; `analyze_search_data` stays local.
- Google Search results are never scraped.

## Development

```
pnpm install
pnpm check                        # types, build, tests
node scripts/check-sources.mjs    # every rule's source page still exists
```

Commit `dist/` after changing `src/`. Design and roadmap: [docs/DESIGN.md](docs/DESIGN.md).

## Contributing

A new check needs a rule in `src/rules.ts` with a source URL and an honest level, and a test.

## Licence

Code: MIT. Documentation summaries: see [NOTICE.md](NOTICE.md).
