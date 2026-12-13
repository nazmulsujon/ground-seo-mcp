# Crawling and indexing

Tags: see 01. `S` = https://developers.google.com/search/docs/crawling-indexing · `C` = https://developers.google.com/crawling/docs. Read 2026-12-13.

## Crawlers (C/crawlers-fetchers/…, S/googlebot)
- [FACT] Three groups: common crawlers (always obey robots.txt), special-case (AdsBot, Storebot, Mediapartners…; may ignore `*`), user-triggered fetchers (Site Verifier, PageSpeed, Read Aloud, Google-Agent, Gemini Notebook, APIs-Google, Feedfetcher…; generally ignore robots.txt).
- [FACT] Search uses Googlebot Smartphone mainly; one robots token `Googlebot` for both. Crawls mostly from US IPs.
- [FACT] Size limits: default 15MB per file; **Googlebot for Search: first 2MB of a supported file (uncompressed), 64MB PDF**; each JS/CSS resource has the same limit.
- [FACT] HTTP/1.1 and HTTP/2; gzip, deflate, br. Caching via `ETag` (preferred) / `Last-Modified`; return 304 when unchanged.
- Verify real Googlebot by reverse+forward DNS or published IP JSON; user-agent strings are spoofed. Web Bot Auth is experimental.
- `Google-Extended` (control token only, no own UA), `GoogleOther` (R&D, no product effect), `Google-InspectionTool` (testing tools only).
- [REC] If using a CDN/WAF bot blocker, allow verified Google-Agent (agentic actions for users).

## Crawl budget (C/crawl-budget, C/myths-about-crawling)
- [FACT] Matters mainly for 1M+ page sites, 10k+ rapidly changing, or many "Discovered – currently not indexed". Small sites: sitemap + Page Indexing report is enough.
- [FACT] Budget = capacity (server health: speed, 5xx, 429 reduce it) + demand (popularity, staleness, quality, inventory).
- [REC] Consolidate duplicates; robots-block useless URL spaces; 404/410 removed pages; no soft 404s; accurate `lastmod`; short redirect chains.
- [MYTH] `crawl-delay` is ignored. Compressed sitemaps add no budget. Fake freshness does not help. Query parameters are fine. 4xx (except 429) waste no budget. Crawl rate is not a ranking factor. `noindex` pages are still crawled.

## Status codes and errors (C/troubleshooting/…)
- 2xx: may be indexed (empty/error text → soft 404). 301/308: strong canonical signal; 302/307: weak. 304: unchanged.
- 4xx (except 429): not used; indexed URLs get removed. 404 = 410 for indexing. Do not use 401/403 to slow crawling.
- 5xx/429: crawl slows; persistent → URLs dropped. DNS/network errors behave like 5xx; unreachable pages drop within days.
- Googlebot follows up to 10 redirect hops.

## robots.txt (C/robots-txt/…, S/robots/intro)
- [REQ] Root of each host/protocol/port; UTF-8; max 500 KiB. Supported fields only: `user-agent`, `allow`, `disallow`, `sitemap` (absolute URL). `Host`, `crawl-delay`, `noindex` are not supported.
- Most specific user-agent group wins; `*` group is not merged with a specific one. Longest rule path wins; ties → `allow`. `*` and `$` wildcards. Paths case-sensitive; non-ASCII paths are percent-encoded for matching.
- robots.txt fetch: 3xx >5 hops = 404; 4xx (except 429) = no restrictions; 5xx/429 = stop crawling 12h, then last good copy up to 30 days. Cached ~24h.
- [REQ] Not an indexing control; URL can show without snippet. Never block a page whose `noindex` must be seen. Do not block CSS/JS needed for rendering. Not a security tool.

## Indexing and serving controls (S/robots-meta-tag, block-indexing, special-tags, control-what-you-share)
- `noindex`, `nofollow`, `none`, `nosnippet`, `max-snippet:N`, `max-image-preview:none|standard|large`, `max-video-preview:N`, `notranslate`, `noimageindex`, `unavailable_after`, `indexifembedded`; meta or `X-Robots-Tag` header (for PDF/images). Conflicts → most restrictive.
- [FACT] `nosnippet`/`max-snippet` also limit AI Overviews/AI Mode input. `data-nosnippet` on span/div/section.
- [MYTH] `noarchive`, `nocache`, `nositelinkssearchbox`, meta keywords, `rel=next/prev`, HTML `lang` attribute: ignored by Search (language is detected from visible text).
- Supported meta: description, robots/googlebot, notranslate, nopagereadaloud, google-site-verification, charset, refresh, viewport, rating.
- [REQ] An invalid element in `<head>` (e.g. `img`, `iframe`) ends Google's reading of the head (S/valid-page-metadata).
- JS changing a `noindex` may never run: if a page should be indexed, never ship `noindex` in the initial HTML.

## Canonicalization (S/canonicalization, consolidate-duplicate-urls, …-troubleshooting)
- [FACT] Strength: redirects ≈ `rel=canonical` > sitemap. Signals stack. Google may choose differently (hint, not rule). HTTPS and hreflang-cluster URLs preferred.
- [REC] Self-referencing absolute canonical in `<head>`; same signal everywhere (sitemap, canonical, internal links). No canonical to a fragment; do not use robots.txt, removal tool or noindex for canonicalization. In JS apps put canonical in server HTML and never change it client-side.
- Different languages are not duplicates only if the **main content** is translated.
- Diagnose with URL Inspection "Google-selected canonical"; re-clustering can take up to 2 weeks.

## Links and URLs (S/links-crawlable, url-structure, qualify-outbound-links)
- [REQ] Crawlable link = `<a href="resolvable URL">`. JS-injected is fine in that form. No fragment-based routing (use History API).
- [REC] Descriptive, concise anchor, natural, not stuffed, not "click here"; image links use alt; don't chain links; every important page gets at least one internal link. Cite external sources normally; `nofollow` only when distrusting.
- [REQ] Paid links `sponsored` (or nofollow); UGC `ugc`/`nofollow`.
- [REC] Readable words, audience's language (Arabic allowed, percent-encode in href), hyphens not underscores, few parameters, consistent case. Faceted/filter URLs: block or keep `&`, stable order, 404 empty combos.

## Sitemaps (S/sitemaps/…)
- [FACT] Small (≤~500 pages), well-linked sites may not need one; submitting is only a hint.
- [REQ] ≤50,000 URLs / 50MB per file; absolute canonical URLs; UTF-8. Index file: no nesting.
- [FACT] `priority` and `changefreq` ignored. `lastmod` used only if verifiably accurate (significant changes; not copyright-year bumps).
- Image sitemap: up to 1,000 images per URL. News sitemap: last 2 days only. Video sitemap needs thumbnail, title, description, content_loc or player_loc.
- Submit via Search Console, API, or `Sitemap:` line. Re-crawl single URLs with URL Inspection (quota; repeating does not speed up).

## JavaScript (S/javascript/…)
- [FACT] Crawl → render (queued, evergreen Chromium) → index. Non-200 pages may not be rendered. No state between loads (cookies/storage cleared); permissions declined; no WebSocket/WebRTC.
- [REC] Server-side/static rendering preferred; dynamic rendering is a deprecated workaround. Real status codes; SPA errors → redirect to 404 or add noindex. Fingerprint asset filenames. Lazy-load by viewport (not on user interaction), never above the fold. Check rendered HTML in URL Inspection / Rich Results Test.

## Mobile-first (S/mobile/…)
- [REC] Responsive design. Same content, headings, structured data, titles, descriptions, alt text and robots tags on mobile. Primary content must not require a tap/scroll event to load (accordions/tabs are fine).

## Redirects, moves, testing, downtime, removals
- Server 301/308 preferred; meta refresh 0s = permanent; delayed = temporary; JS only as last resort.
- URL move: map old→new, one change at a time, no chains, no mass-redirect to home, update canonicals/internal links/sitemap/hreflang, Change of Address for domain changes, keep redirects ≥1 year, re-upload disavow on the new property. 301 loses no PageRank.
- Hosting/CDN change: test, lower DNS TTL, make sure firewall does not block Googlebot.
- A/B tests: no cloaking, canonical to original, 302 (not 301), end promptly.
- Temporary closure: keep site up with limited function; 503 + Retry-After only for 1–2 days; never 503 robots.txt, never 403/404/noindex.
- Removal: Removals tool is temporary (~6 months); permanent = delete, password, or noindex. Redact files properly before publishing.
- Indexable types include HTML, PDF, Office docs, images, video (S/indexable-file-types).
- AMP: optional, same standards as any page (S/amp).
