# Generative AI: AI features in Search, AI content, controls

Tags: see 01. Base: `https://developers.google.com/search`. Read 2026-12-13.

## Optimizing for AI Overviews / AI Mode (/docs/fundamentals/ai-optimization-guide) — 2026-12-02
- [FACT] AI features are built on core ranking: retrieval-augmented generation (grounding) from the Search index, plus query fan-out (related sub-queries). Optimizing for them is still SEO ("AEO/GEO" included).
- [REQ] Eligibility: indexed and eligible to show with a snippet; site not excluded in the Search Console generative AI control.
- [REC] Non-commodity content: unique, first-hand viewpoint (example: a real experience story beats a generic "7 tips" list). Accurate and updated. Clear paragraphs/headings. Good images and video.
- [REQ] Do not create pages for every query variation or fan-out query to manipulate rankings/AI answers (scaled content abuse).
- [REC] Crawlable, semantic HTML where possible (perfect code not needed), JavaScript SEO practices, good page experience, less duplication, verify in Search Console.
- [REC] Local/ecommerce: keep Google Business Profile and Merchant Center current.
- [REC] Optional: agent-friendly site (accessibility tree, DOM, screenshots); Universal Commerce Protocol emerging.
- [MYTH] llms.txt, AI text files, special markup or Markdown: Google Search ignores them (no help, no harm).
- [MYTH] "Chunking" content for AI. No ideal page length.
- [MYTH] Rewriting in a special style or chasing long-tail variants for AI.
- [MYTH] Buying/seeding inauthentic "mentions".
- [MYTH] Structured data is not required for AI features; no special schema (still useful for rich results).
- [REC] Measure in Search Console: generative AI performance report, Insights query groups, impression share, platform properties for YouTube/Instagram/TikTok/X.

## Source selection and accuracy (/docs/fundamentals/gen-ai-attribution-factuality) — 2026-12-10
- [FACT] Ranked results → snippets to the model → fan-out searches → grounded answer with supporting links → display by relevance, quality, diversity.
- [FACT] Extra strictness for sensitive/YMYL; AI answer may not show if unreliable.
- [REC] If wrong about you: feedback link under the answer; fix your page and request recrawl; urgent → Removals tool (~6 months, affects all Search); syndication partners should noindex copies.
- [REQ] Do not change dates without substantial content change (also stated as a practice here).

## Controls (/docs/fundamentals/gen-ai-controls) — 2026-11-24
| Goal | Control |
|---|---|
| Out of AI features in Search/Discover, stay in Search | Search Console "Search generative AI" control (not a ranking signal) |
| Limit Gemini training/grounding outside Search | robots.txt `Google-Extended` (no effect on Search) |
| Block R&D crawls | robots.txt `GoogleOther` |
| Limit text used | `nosnippet`, `max-snippet`, `data-nosnippet` |
| Remove entirely | `noindex` |
- [FACT] Google says it intends to support `user-agent: __usage_ai-training` in early 2027.
- Default (no controls): content Googlebot can access may be used in Search AI features and, per the controls, for model training.

## AI-generated content on your site (/docs/fundamentals/using-gen-ai-content) — 2026-12-01
- [FACT] Gen-AI is fine for research and structuring original content; method is not the problem, lack of value is.
- [REQ] Mass pages without added value = scaled content abuse. Output must meet Essentials and spam policies.
- [REQ-practice] Manually fact-check everything before publishing, including title, meta description, structured data, alt text.
- [REC] Tell readers how content was made when they would wonder.
- [REQ, Merchant Center] AI images need IPTC `DigitalSourceType` = `TrainedAlgorithmicMedia`; AI product titles/descriptions labelled.
- Quality Rater Guidelines 4.6.5 (scaled abuse) and 4.6.6 (little effort/originality/value) describe what raters mark lowest.
