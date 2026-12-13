# Search appearance (titles, snippets, images, video, page experience)

Tags: see 01. `A` = https://developers.google.com/search/docs/appearance. Read 2026-12-13.

## Title links (A/title-link)
- [REC] Unique `<title>` on every page; descriptive, concise; no vague "Home"; no keyword repetition or boilerplate; brand concisely with a delimiter.
- [REC] One clearly most prominent main heading (e.g. first `<h1>`). **Title language and script must match the page's main content** (Arabic page → Arabic title, not English/transliteration).
- [FACT] Google may build the link from title, H1/headings, og:title, prominent text, anchors, WebSite markup. No length limit; truncated to device width.

## Snippets (A/snippet, featured-snippets)
- [FACT] Snippets come mainly from page content, per query; meta description used when better. No length limit.
- [REC] Unique meta description per page with concrete facts (what, where, hours, price); no keyword lists.
- "Read more" deep links: content visible without expanding, don't force scroll position, keep URL hash.
- Cannot opt in to featured snippets; opt out with `nosnippet` or low `max-snippet`.

## Site name, favicon, sitelinks, dates (A/site-names, favicon-in-search, sitelinks, publication-dates)
- [REC] `WebSite` JSON-LD (`name`, `url`, `alternateName`) on the home page only; consistent with og:site_name/title/headings; domain or subdomain level only; generic names ("Best Dentists In Iowa") rarely used.
- [REQ for favicon] Square, ≥8px (recommend >48px), stable URL, crawlable by Googlebot and Googlebot-Image, one per hostname.
- [FACT] Sitelinks are automatic: clear titles, logical structure, concise internal anchors help.
- [REC] Visible "Published"/"Last updated" date plus `datePublished`/`dateModified`, consistent; never future dates or event dates; minimise other dates on the page.

## Images (A/google-images)
- [REQ] `<img src>` (also inside `<picture>` with fallback); CSS background images are not indexed. Formats: BMP, GIF, JPEG, PNG, WebP, SVG, AVIF.
- [REC] Image near relevant text; descriptive short filename (translate for localised pages); meaningful alt without stuffing; high quality but optimised; same URL for same image; image sitemap; `og:image`/`primaryImageOfPage` representative, not logo or text-heavy.

## Video (A/video)
- [REQ for video features] Watch page indexed and performing, video visible on it, valid stable thumbnail (≥60x30), supported format; dedicated watch page where the video is the main content. `VideoObject`/video sitemap/OGP; allow fetching the file for previews and key moments.

## Page experience (A/page-experience, core-web-vitals)
- [FACT] No single "page experience signal". Core Web Vitals are used by ranking: LCP ≤2.5s, INP <200ms, CLS <0.1. Other aspects (HTTPS, mobile, ads, interstitials, clear main content) do not directly raise rank but align with what is rewarded.
- [MYTH] A perfect score guarantees or is needed for ranking. Relevance can outrank poor experience.
- [REC] No full-page intrusive interstitials or consent redirects; use small banners (A/avoid-intrusive-interstitials).

## Discover and favourites (A/google-discover, favorites, search-profiles)
- [FACT] Indexed + policy-compliant is enough; no special markup; traffic is unpredictable.
- [REC] No clickbait; images ≥1200px wide, 16:9, `max-image-preview:large`.
- "Add to favorites" button / deeplink (`google.com/preferences/favorites?q=domain`) and Search profile badge.

## Local and business (A/establish-business-details, top-places-list, regional pages)
- [REC] Claim Google Business Profile; verify in Search Console; `Organization` (logo) and breadcrumb markup; publish support contact methods.
- "Top places" lists: only businesses with a physical location; lists must be genuine, not sponsored, not templated.
- Aggregator, supplier, ecosystem, job, places-site and country badge features apply only to EEA, South Africa or Türkiye — **not Saudi Arabia**.
- [FACT] Translated results exist for Arabic and Bengali among others; opt out with `notranslate`.

## Other
- Web Stories need valid AMP and their own content policy; flexible sampling and paywall markup are for publishers; package tracking and UGC Fresh Data are closed or gated programmes; ad-network/translate page is for ad networks.
