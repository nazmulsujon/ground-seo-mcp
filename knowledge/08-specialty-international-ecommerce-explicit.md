# Specialty guides: multilingual, ecommerce, explicit content

Tags: see 01. `SP` = https://developers.google.com/search/docs/specialty. Read 2026-12-13.

## Multilingual / multi-regional (SP/international/…) — relevant to multilingual sites
- [REC] A separate URL per language; do not switch by cookie, IP or browser language; do not auto-redirect between languages; offer visible language links.
- [FACT] Googlebot sends no `Accept-Language` and mostly crawls from the US. Language is detected from **visible content** (not `lang`, not URL, not hreflang).
- [REC] One language per page, including navigation; no side-by-side translation; translate title, description, filenames, alt text.
- [REQ for hreflang] Every version lists itself and all others; return links mandatory; absolute URLs; codes ISO 639-1 + optional ISO 3166-1 (`ar`, `en`, `ar-SA`); a country code alone is invalid; `UK`, `EU` ignored; `x-default` for unmatched. One method only (HTML head, HTTP header or sitemap). Head must be valid.
- [FACT] Versions are duplicates only if the main content is untranslated. Cross-language canonical is wrong: canonical stays in the same language.
- Country targeting signals: ccTLD (strong, e.g. `.sa`), hreflang, server IP (weak), local address/phone, currency, local links, Business Profile. Locational meta tags are ignored.
- [MYTH] Keywords in domain do little; but a `.com` can target a country through content and the above signals.

## Ecommerce (SP/ecommerce/…)
- Surfaces: Search, Images, Lens, Shopping (needs Merchant Center), Business Profile, Maps.
- [REC] Menu → category → product links with `<a href>`; search boxes are not crawled; link important items more. URL per variant; consistent canonical; paginated pages self-canonical (not page 1); no fragment pagination; `rel=next/prev` unused; "load more"/infinite scroll need real paginated URLs.
- [REC] New site: verify Search Console, submit sitemap, Business Profile, Merchant Center; prefer keeping the site crawlable with "out of stock" over hiding it.
- [REC] Reviews: first-hand evidence, measurements, photos, comparisons, pros and cons; length is not the goal (SP/ecommerce/write-high-quality-reviews).

## Explicit content (SP/explicit/…)
- Label adult pages `meta rating=adult`, separate them on a subdomain, let Googlebot through age gates. Wrongly filtered: fix, wait 2–3 months, request review. Massage-type and similar sites can be wrongly flagged.
