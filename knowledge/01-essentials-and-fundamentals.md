# Essentials and SEO fundamentals

Tags: **[REQ]** Google states it as required (eligibility or policy) · **[REC]** recommended best practice · **[MYTH]** Google says it does not matter / is false · **[FACT]** how Google works.
Base URL: `https://developers.google.com/search` (paths below are appended to it). Read 2026-12-13.

## Search Essentials (/docs/essentials) · (/docs/essentials/technical)
- [REQ] Three minimum technical requirements: Googlebot is not blocked; the page returns HTTP 200; the page has indexable content (supported file type, no spam-policy violation).
- [REQ] Follow the spam policies (see 02).
- [FACT] Meeting every requirement does not guarantee crawling, indexing or serving. Appearing in Search costs nothing.
- [REQ] robots.txt only blocks crawling; the URL can still appear. To keep a page out, use `noindex` and leave it crawlable.
- [REC] Key practices: helpful people-first content; use the words searchers use in title, main heading, alt text, link text; crawlable links; tell people about the site; follow image/video/structured data/JavaScript guides; control what should not appear.

## How Search works (/docs/fundamentals/how-search-works)
- [FACT] Stages: crawling → indexing → serving. Not every page passes each stage. No payment improves crawl or rank.
- [FACT] Google renders pages and runs JavaScript with a recent Chrome. Server errors (HTTP 500) make Googlebot slow down.
- [FACT] Indexing clusters similar pages and picks one canonical; language, country and page usability are stored as signals.
- [FACT] Results depend on the searcher's location, language and device. "Indexed but not showing" can mean irrelevance, low quality, or a robots rule.

## SEO Starter Guide (/docs/fundamentals/seo-starter-guide)
- [FACT] Changes take hours to months; wait a few weeks before judging.
- [REQ-ish] Do not hide CSS/JS from Googlebot. Google crawls mostly from the US; location-adaptive pages must still be fine from there.
- [REC] Descriptive URLs; group similar topics in directories (matters mainly above a few thousand URLs).
- [REC] One URL per piece of content; redirect duplicates, else `rel=canonical`.
- [REC] Content: well written, unique (not rehashed), up to date or removed, people-first.
- [REC] Think about how novices and experts phrase the same need.
- [REC] Ads/interstitials must not block reading.
- [REC] Descriptive anchor text. Link out only to trusted resources, else `nofollow`. User-posted links get `nofollow`/`ugc` automatically.
- [REC] Title: unique, clear, concise, accurate; may include business name and location. Meta description: short, unique per page.
- [REC] Sharp images near relevant text with descriptive alt text. Video on its own page with descriptive title/description.
- [REC] Promote the site (social, community, offline); over-promotion can look like manipulation.
- [MYTH] meta keywords tag is ignored.
- [MYTH] Keywords in domain/URL have hardly any ranking effect (beyond breadcrumbs).
- [MYTH] No minimum, maximum or ideal content length.
- [MYTH] TLD matters only for country targeting, weakly.
- [MYTH] Subdomain vs subdirectory: choose what suits the business.
- [MYTH] No duplicate-content "penalty" for your own multiple URLs (copying others is different).
- [MYTH] Heading order/number does not matter to Search (matters for accessibility).
- [MYTH] E-E-A-T is not a ranking factor. PageRank is only one signal.

## Helpful content (/docs/fundamentals/creating-helpful-content)
Self-check questions (use as a review checklist):
- Original information/analysis? Complete? Beyond the obvious? Adds value over sources and over other results?
- Honest, descriptive title/H1, no exaggeration? Free of errors and sloppiness? Not mass-produced across many sites/pages?
- Trust: clear sourcing, author/About info, demonstrated first-hand experience, no easily verified errors?
- Intended audience exists? Site has a main purpose? Reader can achieve the goal and feels satisfied?
Warning signs (search-engine-first): made mainly for traffic; many unrelated topics; heavy automation; summarising others; chasing trends; reader must search again; writing to a word count; niche without expertise; answering the unanswerable; faking freshness by changing dates; adding/removing content to "look fresh" [MYTH].
- [FACT] E-E-A-T: trust matters most; extra weight for YMYL (health, money, safety). Quality raters do not set rankings.
- [FACT] "Main content" = anything that directly serves the page purpose (text, media, tools, UGC, tabbed content, titles/headings). Raters judge effort, originality, talent/skill, accuracy.
- [REC] Who / How / Why: show who wrote it (byline where expected, author page); explain how it was made (testing evidence, AI/automation disclosure where a reader would wonder); why = to help people.
- [REQ] Fake author personas (AI headshots, made-up names/credentials) are deception. Automation used mainly to manipulate rankings violates spam policy.

## Hiring an SEO / third-party tools (/docs/fundamentals/do-i-need-seo, /docs/fundamentals/third-party-seo)
- [FACT] Nobody can guarantee #1. Small local businesses can do much of the work themselves.
- [FACT] Google does not evaluate or endorse third-party SEO tools; they have no internal ranking data; their scores and predictions are their own.
- [REC] Good advice cites official Google docs or says it is opinion/data. Check tool audit findings against official guidance before changing the site. Use Search Console as first-party data.

## Get on Google / maintain (/docs/fundamentals/get-on-google, get-started, get-started-developers)
- [REC] Check `site:domain` (not exhaustive). Causes of missing pages: no links in, new site, hard-to-crawl build, crawl errors.
- [REC] Local business: claim the Business Profile.
- [REC] Mobile-friendly, fast, HTTPS. Sitemaps for important pages. `nofollow` paid, login and untrusted links. Real 404 for removed pages; 301 permanent, 302 temporary.
- [REC] Googlebot treats each URL independently: every page reachable through `<a href>` links with text/alt; each JS app screen has its own URL.
- [REQ] Content must be text in the DOM: text inside video/canvas/plugins or CSS `content` is not indexed.

## Debugging (/help/debug, /help/report-quality-issues)
- Tools: URL Inspection, Rich Results Test (also accepts pasted code; localhost via a tunnel), robots.txt report, rich result reports.
- Spam/malware/phishing reports have their own forms; report text is shown to the site owner, so include no personal data.
