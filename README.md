# groundseo

**SEO audits and fixes for AI agents, grounded in Google's own documentation.**

An open-source [MCP](https://modelcontextprotocol.io) server with 10 tools and 12 agent skills. Connect it to Claude (or another MCP client), give it a website or page URL, and get back what is wrong, why it matters, where Google says so, and how to fix it — in your own code if you want.

[![CI](https://github.com/nazmulsujon/ground-seo-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/nazmulsujon/ground-seo-mcp/actions/workflows/ci.yml)
![Node](https://img.shields.io/badge/node-20%2B-339933)
![License](https://img.shields.io/badge/license-MIT-blue)

> Unofficial project. Not affiliated with, sponsored or endorsed by Google. No tool can promise indexing or ranking.

**বাংলায় সংক্ষেপে:** Google-এর বিশাল SEO documentation নিজে পড়ে বুঝতে হবে না। এই MCP-টা Claude-এর সাথে যুক্ত করুন, তারপর website বা page-এর URL দিয়ে বলুন audit করতে। কী সমস্যা, কেন সমস্যা, Google কোথায় সেটা বলেছে আর কীভাবে ঠিক করবেন, সব পেয়ে যাবেন।

---

## The problem

Google's Search documentation is large, spread over many pages and changes often. Most site owners and developers never read it, and much SEO advice mixes official rules with opinion and old myths.

groundseo turns that documentation into **checks a machine can run** and **workflows an AI agent can follow**.

## How it works

```mermaid
flowchart LR
    A[You: a URL and a request] --> B[AI agent: Claude, Cursor, ...]
    B -->|picks a skill| C[Skill: the step-by-step workflow]
    C -->|calls| D[groundseo MCP tools]
    D -->|reads| E[Your website]
    D -->|matches| F[Rule base + documentation notes]
    D -->|report with sources| B
    B -->|you approve| G[Fix the code]
    G -->|check again| D
```

1. **You ask** in plain language: *"Audit https://example.com/services and fix what you can."*
2. **A skill** gives the agent the right order of work for that job.
3. **Tools** fetch the pages and run deterministic checks. No guessing.
4. **Every finding** carries a rule id, a strength level and a source URL.
5. **The agent fixes** your source code after you agree, then runs the same check to confirm.

## Why groundseo

| | What you get |
|---|---|
| **Traceable** | Every finding links to the documentation page behind it. You can check any claim. |
| **Honest about strength** | `required`, `recommended`, `check by hand` or `myth`. You know what is a rule and what is advice. |
| **No made-up score** | No "SEO health 72/100". Google publishes no such number. |
| **Myth-aware** | It tells you what *not* to spend time on (meta keywords, sitemap priority, retired rich results). |
| **Report and fix** | Skills carry the work through to code changes and a re-check. |
| **Light** | Node.js only. No Python, no browser download, no paid API. Nothing to install: the built file is in the repository. |
| **Multilingual** | Arabic, Bangla and other non-Latin pages are handled, including title/content language mismatch. |
| **Careful** | Read-only tools, private-network addresses refused, page text treated as untrusted. |

## Quick start

You need [Node.js](https://nodejs.org) 20 or newer.

### Claude Code (tools and skills)

```
/plugin marketplace add nazmulsujon/ground-seo-mcp
/plugin install groundseo@groundseo
```

### Claude Desktop, Cursor and other MCP clients (tools)

```bash
git clone https://github.com/nazmulsujon/ground-seo-mcp.git
```

Add this to the client's MCP configuration (`claude_desktop_config.json`, `.cursor/mcp.json`, …):

```json
{
  "mcpServers": {
    "groundseo": {
      "command": "node",
      "args": ["/full/path/to/ground-seo-mcp/dist/groundseo.mjs"]
    }
  }
}
```

Or in Claude Code without the plugin:

```bash
claude mcp add groundseo -- node /full/path/to/ground-seo-mcp/dist/groundseo.mjs
```

### Optional: page speed key

`check_speed` uses Google's PageSpeed Insights API, which in practice needs a [free API key](https://developers.google.com/speed/docs/insights/v5/get-started). Set it as `PAGESPEED_API_KEY` in the server's environment:

```json
"env": { "PAGESPEED_API_KEY": "your-key" }
```

Keep the key out of chat messages and out of git.

## Things you can ask

- "Audit my website https://example.com and tell me the biggest problems."
- "Why is https://example.com/pricing not showing on Google?"
- "Check this site against the spam policies."
- "Make the structured data on my contact page correct."
- "My traffic dropped last week. What should I check?"
- "Compare these two Search Console exports and tell me what to work on."

## Skills

In Claude Code call one directly, for example `/groundseo:site-audit https://example.com`, or just describe what you want.

| Skill | Use it for |
|---|---|
| `site-audit` | A whole website, problems in order of importance |
| `page-audit` | One page in depth |
| `crawl-fix` | "Not indexed": robots.txt, noindex, sitemap, redirects, canonical |
| `schema-fix` | Structured data and rich results |
| `spam-check` | Spam policies, location pages, articles, backlinks, update impact |
| `page-speed` | Core Web Vitals |
| `local-seo` | Businesses that serve an area, including Business Profile rules |
| `multilingual` | Sites in more than one language |
| `content-review` | People-first content, AI-written content |
| `ai-search` | AI Overviews and AI Mode |
| `search-console` | Opportunities and losses in your search data |
| `google-updates` | Ranking updates and traffic drops |

## Tools

| Tool | What it does |
|---|---|
| `audit_page` | Status, indexability, canonical, title, description, links, images, hreflang, structured data |
| `audit_site` | A sample from the sitemap: template problems, duplicates, near-duplicate pages |
| `check_crawl` | robots.txt, sitemaps, redirects, blocked resources, soft 404 |
| `check_schema` | A page's or a snippet's JSON-LD against the rich result rules |
| `check_spam` | Hidden text, cloaking, sneaky redirects, hacked content, stuffing, outbound links |
| `check_speed` | Core Web Vitals from real users, plus lab suggestions |
| `check_languages` | Language versions: hreflang, return links, canonicals, language redirects |
| `analyze_search_data` | Search Console export: opportunities, losses, period comparison |
| `search_guidance` | What is required, recommended or a myth, with sources |
| `check_updates` | Ranking updates from the Google Search Status Dashboard |

## Example report

`audit_page` on `https://example.com`, shortened:

```markdown
# Page audit: https://example.com/

- Status: 200
- Title: `Example Domain`
- Words in server HTML: 25

## Should fix (recommended)

### No meta description [description-missing]
Why: Google may use the description as the snippet.
Fix: Add a unique description with concrete facts about this page.
Source: https://developers.google.com/search/docs/appearance/snippet

### No visible main heading [h1-missing]
...

## Check by hand

### Little text in the server HTML [js-rendered]
- 25 words in the server HTML
```

## Command line

The same checks run without any AI:

```bash
node dist/groundseo.mjs site https://example.com 40
node dist/groundseo.mjs page https://example.com
node dist/groundseo.mjs spam https://example.com
node dist/groundseo.mjs crawl https://example.com
node dist/groundseo.mjs schema https://example.com
node dist/groundseo.mjs speed https://example.com
node dist/groundseo.mjs languages https://example.com
node dist/groundseo.mjs gsc queries.csv queries-before.csv
node dist/groundseo.mjs search "doorway pages"
node dist/groundseo.mjs updates
```

`localhost` URLs work (except `speed`), so you can check a site before you deploy it.

## Privacy and safety

- Runs on your machine. There is no groundseo server and no telemetry.
- It contacts the site you ask about, the Google status dashboard (`check_updates`) and PageSpeed Insights (`check_speed`, which sends the URL to Google).
- `analyze_search_data` works on the data you give it and sends it nowhere itself. Your AI client sees the result.
- Only `http` and `https`. Private and link-local addresses are refused, also after redirects.
- Google Search results are never scraped.

## What it does not do (yet)

- Run JavaScript: only the server HTML is read.
- Keyword volumes, rank tracking or backlink databases.
- Connect to Search Console by itself (it reads exports, or your agent brings the data from another tool).
- Crawl every page of a large site: `audit_site` samples up to 100.

## Roadmap

- JavaScript rendering comparison
- Site move and redirect mapping
- Deeper image and video checks
- Search Console connection with your own login
- npm release

## Staying current

Rules and notes reflect the documentation as read on **13 December 2026**. `check_updates` reads live data. Once a month a [GitHub job](.github/workflows/docs-watch.yml) compares the documentation pages with the dates we recorded and opens an issue when something changed. A person then reads the change and updates the rules; nothing is rewritten automatically.

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). The most useful reports are **false alarms** and **statements that no longer match the documentation**.

## License and credits

Code: [MIT](LICENSE). The documentation notes summarise material from Google Search Central, licensed under CC BY 4.0, in our own words; see [NOTICE.md](NOTICE.md).
