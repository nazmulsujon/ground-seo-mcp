# Spam policies, ranking systems, core and spam updates

Tags: see 01. Base: `https://developers.google.com/search`. Read 2026-12-13.

## Spam policies (/docs/essentials/spam-policies) — page dated 2026-11-23
All are [REQ] (violation → lower rank or removal; automated or manual action). Policies also cover manipulating generative AI answers.

| Policy | What it forbids |
|---|---|
| Cloaking | Different content to crawlers vs users |
| Doorway abuse | Pages/sites made for near-identical queries that funnel to the same thing; many domains or city pages |
| Expired domain abuse | Buying an old domain to rank low-value content |
| Hacked content | Injected code/pages/links/redirects |
| Hidden text/links | White-on-white, off-screen, zero size, 1-character links. Accordions, tabs, sliders, tooltips, screen-reader text are fine |
| Keyword stuffing | Lists of phone numbers, blocks of city names, unnatural repetition |
| Link spam | Paid/goods-for links, excessive exchanges, automated links, optimized anchors in guest posts/PR/advertorials, **low-quality directory/bookmark links**, widget/footer links across sites, forum signature links, low-value content made for links. Paid links are fine only with `rel=sponsored`/`nofollow` |
| Machine-generated traffic | Automated queries/scraping of Google without permission, including rank checking |
| Malicious practices | Malware, unwanted software, **back-button hijacking** (new) |
| Misleading functionality | Promising a tool/service the page does not provide |
| Scaled content abuse | Many pages mainly to rank, little value, any production method: gen-AI mass pages, scraping/translating/synonymising, stitching, multiple sites to hide scale |
| Scraping | Republishing others' content without added value |
| Site reputation | Third-party content placed on a host mainly to use its ranking. Since the EEA change: outside EEA manual action; inside EEA ranked separately |
| Sneaky redirects | Deceptive redirects (e.g. mobile users to another domain). Moves, merges, login redirects are fine |
| Thin affiliation | Copied merchant descriptions/reviews |
| User-generated spam | Comment/forum/account spam |
| Other demotions | Many copyright/personal-info removals; circumvention with new subdomains/sites; scams and impersonation, false business info |

## Spam updates (/docs/ranking/spam-updates)
- [FACT] Notable improvements to automated spam detection (e.g. SpamBrain), announced on the Search Status Dashboard.
- [REC] If affected, check the spam policies. Recovery can take months of compliance.
- [FACT] For link spam updates, ranking benefit that came from spam links is gone for good.

## Core updates (/docs/ranking/core-updates)
- [FACT] Several a year; broad; do not target specific sites. A drop does not mean a page is bad.
- [REC] Wait for rollout to finish + at least 1 week, compare with the week before it started; check Web/Images/Video/News separately.
- Small drop (e.g. 2→4): do not change drastically. Large drop (e.g. 4→29): assess the whole site with the helpful-content questions.
- [REC] No quick fixes; improve meaningfully; delete only unsalvageable (search-first) content.
- [FACT] Effects take days to months; smaller unannounced core updates happen continuously; no guarantee.

## Staying informed / feedback (/docs/ranking/stay-informed, submit-feedback)
- Dashboard: https://status.search.google.com (history, RSS). Changelog: /updates. Blog.
- Feedback button in Search Console during announced updates (use the update hashtag); does not adjust individual rankings.
- Manual action → fix all affected pages → reconsideration request. SafeSearch review: wait 2–3 months after fixes.

## Ranking principles and systems (/docs/ranking, principles-for-ranking-results, ranking-systems-guide)
- [FACT] Users first; same usefulness standard for every result type incl. AI Overviews; every change tested; no manual ranking tweaks except legal/policy.
- [FACT] Systems work mainly page-level, with some site-wide signals.
- Named systems: BERT, neural matching, RankBrain (meaning beyond exact words); passage ranking; freshness; link analysis/PageRank; original content; exact-match-domain (limits credit for keyword domains); site diversity (usually max 2 listings per site; subdomains usually count as the same site); deduplication (a featured snippet is not repeated); local news; reliable information; reviews; spam detection; removal-based demotions; crisis systems; MUM (not general ranking).
- Retired into core: helpful content system (March 2024), Panda (2015), Penguin (2016), Hummingbird.

## Reviews system (/docs/ranking/reviews-system)
- [FACT] Rewards first-party, in-depth review content by people who know the topic; does not evaluate user reviews on product pages. Listed languages do **not** include Arabic or Bengali.
