# Monitoring and debugging

Tags: see 01. `M` = https://developers.google.com/search/docs/monitor-debug. Read 2026-12-13.

## Search Console routine (M/search-console-start)
- [REC] Check monthly and after every site change: Page indexing, URL Inspection, Performance, Manual actions, Security issues, Core Web Vitals, rich result reports, Sitemaps, Removals, Change of Address.
- AI features: Generative AI performance report, Insights query groups and impression share (AI query guide). Platform properties for YouTube/Instagram/TikTok/X (M/analyze-social-video-content).

## Traffic-drop diagnosis (M/debugging-search-traffic-drops) — work in this order
1. Data anomalies page (reporting glitch?).
2. Status dashboard: update running or just finished? Wait until complete + 1 week.
3. Manual actions and Security issues.
4. Technical: Crawl stats, Page indexing, URL Inspection (noindex, robots, server, redirects).
5. Compare in Performance: 16 months (seasonality), 3 months vs previous and year over year; per search type, query, page, country, device.
6. Google Trends: demand change for everyone or only us?
7. Site move in progress?
Reading the shape: impressions + clicks down = ranking/indexing/demand; clicks down only = title/snippet or other results more attractive; large sustained position loss = whole-site quality review; small shift = leave it.

## Query opportunity analysis (M/bubble-chart-analysis)
- Low position + high CTR → improve or create the page (best opportunity).
- Top position + low CTR → title/description, rich results, or the answer is already on the results page (phone/hours queries).
- Low + low → decide whether the query belongs to the business at all.

## Analytics (M/google-analytics-search-console, identify-google-search-traffic)
- [FACT] GSC clicks ≠ GA sessions (timezone is Pacific, consent/ad blockers, canonical vs any URL, bots, tag coverage). Trends should match.
- [FACT] Referer is only `https://www.google.com/` (no query); can be blank. AI-feature clicks are tagged `googsrc=ai-uk` **only for UK users**.

## Google Trends (M/trends-start)
- [REC] Compare terms per country/city, rising queries, seasonality, publish before demand peaks. Do not write only because something trends.

## Search operators (M/search-operators)
- `site:` (not exhaustive; good for spotting hacked/spam pages), `filetype:`, `src:`, `imagesize:`. URL Inspection is more reliable. Manual searches only; automated scraping of Google breaks spam policy.

## Security and abuse (M/security, prevent-abuse)
- [REQ] No malware, unwanted software, deceptive download/“play” ads, fake prompts; third-party widgets and ads are your responsibility.
- [REC] Update software, strong access control, watch logs and Search Console; moderate UGC, `ugc/nofollow`, noindex untrusted pages.
- [FACT] Safe Browsing repeat offenders cannot request review for 30 days.

## Debug tools (/search/help/debug)
URL Inspection (live test, rendered HTML, request indexing), Rich Results Test, Schema Markup Validator, robots.txt report, tunnelling to test localhost.
