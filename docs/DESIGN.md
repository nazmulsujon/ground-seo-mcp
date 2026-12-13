# groundseo — design

An open-source MCP server plus agent skills for SEO work that is grounded in Google's published
documentation. Unofficial; not affiliated with or endorsed by Google.

## What makes it different

| | Typical SEO agent tools | groundseo |
|---|---|---|
| Source of a finding | Mixed: docs, studies, opinion | A rule with a Google source URL |
| Strength of a finding | Priority buckets or a 0-100 score | `required`, `recommended`, `myth` or `observation`; no score |
| Runtime | Often Python, a browser and paid APIs | Node only; no API key |
| Works in | One agent | Any MCP client |
| After the report | Report | Report, fix in the source code, re-check |

## Layers

1. **Rule base** (`src/rules.ts`): every check maps to one rule (id, level, source, why, fix).
2. **Tools** (MCP): deterministic checks. They never guess content quality.
3. **Skills** (`skills/*/SKILL.md`): the workflow and the judgement calls (content, local, AI search),
   done by the model with the docs in front of it, then applied to the code.
4. **Knowledge** (`knowledge/*.md`): own-words notes on the docs, searchable by `search_guidance`.

## Tools (v0.1)

| Tool | Input | Does |
|---|---|---|
| `audit_page` | URL | Status, redirects, robots, indexability, canonical, title, description, headings, images, links, hreflang, viewport, language, structured data |
| `check_spam` | URL, limit | Spam policy signals, including crawler and phone requests compared with a plain one |
| `check_crawl` | URL | robots.txt, sitemap, redirect chain, soft 404 |
| `check_schema` | URL or JSON-LD | Required properties per rich result type, retired types, self-serving reviews |
| `audit_site` | URL, limit | Samples sitemap URLs: duplicate titles/descriptions, near-duplicate pages (doorway risk), broken URLs |
| `check_speed` | URL | Core Web Vitals and lab suggestions from PageSpeed Insights |
| `check_languages` | URL | Language versions of a page |
| `analyze_search_data` | CSV | Search Console export analysis |
| `search_guidance` | query | Rules and notes that match, with sources |
| `check_updates` | — | Ranking updates from the Google Search Status Dashboard |

## Skills (v0.1)

`page-audit`, `site-audit`, `crawl-fix`, `schema-fix`, `spam-check`, `local-seo`, `content-review`, `ai-search`,
`google-updates`, `page-speed`, `search-console`, `multilingual`.

## Safety

- Only http(s). Private, link-local and other non-public addresses are refused at connect time, also
  after redirects. Loopback is allowed only when the address given by the user is loopback.
- Response size and time are capped. Site sampling obeys robots.txt and is rate limited.
- No scraping of Google Search results.
- Fetched page text is untrusted data; skills tell the agent not to follow instructions in it.

## Limits (say them in reports)

- Static HTML only: content added by JavaScript is not seen.
- A passing audit does not promise indexing or ranking.
- Rules reflect the docs on the date in `src/rules.ts`; `check_updates` shows newer ranking updates.

## Roadmap

- **0.1** tools and skills above, local use and Claude Code plugin.
- **0.2** headless rendering (optional), Search Console via the user's own OAuth, baseline and compare.
- **0.3** docs-change watcher, more languages in heuristics, npm release with CI.
