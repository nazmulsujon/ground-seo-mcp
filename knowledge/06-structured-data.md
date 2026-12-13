# Structured data

Tags: see 01. `SD` = https://developers.google.com/search/docs/appearance/structured-data. Read 2026-12-13 (all 40 pages; long code samples skimmed, repeated boilerplate removed).

## Rules for all markup (SD/sd-policies, intro-structured-data)
- [REQ] Formats JSON-LD (recommended), Microdata, RDFa. Page must be crawlable (no robots block/noindex).
- [REQ] Markup only what is visible on that page, true, relevant, current and original. No fake reviews, impersonation, or unrelated types.
- [REQ] All required properties, else no rich result. Fewer complete and accurate properties beat many sloppy ones. Use the most specific type.
- [REC] Same markup on duplicate URLs and on mobile; images crawlable and relevant; link related items with nesting or `@id`.
- [FACT] Never guaranteed. A structured-data manual action removes rich-result eligibility; it does not change web ranking. Google's docs override schema.org.
- Test: Rich Results Test + URL Inspection; Schema Markup Validator for non-Google types; watch Search Console rich result reports after releases.
- [REC] JS/GTM-injected JSON-LD works; prefer server-rendered (required in practice for Product freshness).

## What matters for local-service sites

### LocalBusiness (SD/local-business)
- Required: `name`, `address` (PostalAddress, as complete as possible).
- Recommended: `telephone` (+country code), `url`, `geo` (≥5 decimals), `openingHoursSpecification` (24h = 00:00–23:59; closed = 00:00–00:00), `priceRange` (<100 chars), `department`, most specific subtype (array for several).
- [REQ] **Self-serving reviews get no stars**: `aggregateRating`/`review` about your own business on your own site (incl. embedded Google/Facebook review widgets) is ineligible. These properties are only for sites reviewing *other* businesses.
- Google recommends also following the Organization fields.

### Organization (SD/organization) — on home or about page
- No required properties: `name`, `alternateName` (match site name), `url`, `logo` (≥112x112, works on white), `telephone`, `email`, `address`, `contactPoint`, `sameAs`, `vatID`/`taxID`, `foundingDate`.

### BreadcrumbList (SD/breadcrumb)
- ≥2 `ListItem` with `position`, `name`, `item` (last may omit `item`). Follow a typical user path, not the URL. Desktop only.

### Article / BlogPosting (SD/article), dates, author
- No required properties: `headline`, `image` (16:9, 4:3, 1:1; ≥50K px), `datePublished`, `dateModified` (ISO 8601 with timezone), `author` (Person/Organization with `url`; name only, no titles).

### WebSite (site name) — see 05.

### Review snippet (SD/review-snippet)
- [REQ] Real reviews visible on the page; no aggregating from other sites; incentivised reviews must be disclosed; specific item, not a category; `ratingValue` plus `ratingCount`/`reviewCount` for aggregates.
- Eligible item types include Product, Recipe, Book, Course, Event, Movie, SoftwareApplication, (LocalBusiness/Organization only for third-party review sites). There is no "Service" type in the list.

## Other types (use only when the content really is that)
| Type | Notes |
|---|---|
| Product (merchant listing / snippet / variants) | Merchant listing only if the page sells it: `name`, `image`, `offers.price>0`, `priceCurrency`. Snippet: `name` + one of review/aggregateRating/offers. Single-product pages only. |
| Return / shipping / loyalty | Under Organization, for merchants; Search Console/Merchant Center settings override markup |
| VideoObject | `name`, `thumbnailUrl`, `uploadDate` |
| Image metadata | `contentUrl` + creator/credit/copyright/license; AI images: IPTC DigitalSourceType |
| JobPosting | **Available in Saudi Arabia**; single real open job per page; remove when expired; Indexing API |
| Event | Physical events; region list does **not** include Saudi Arabia |
| QAPage / DiscussionForum / ProfilePage | Only for user-submitted answers/posts; **not** for your own FAQ |
| Recipe, Course list (English), Movie, Software app, Dataset, Math solver, Education Q&A, Speakable (US English), Employer rating, Vacation rental (gated), Book actions (partners), Fact check (being phased out), Paywall | Niche |
| Carousels beta | EEA / Türkiye / South Africa only |

## Removed or not in the list any more
- FAQPage and HowTo rich-result pages now redirect to the changelog (no longer supported features). Also gone: sitelinks search box, vehicle listing, course info, estimated salary, learning video, practice problem, special announcement, critic review. See 09 for dates.
