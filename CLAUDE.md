# groundseo

## Keep it current (most important)

The project is only as good as its match with Google's documentation, which changes often.
Before adding features, check for changes since `DOCS_READ` in `src/rules.ts`:

- https://developers.google.com/search/updates
- https://developers.google.com/crawling/docs/changelog
- https://status.search.google.com

For each change: re-read the page, update `src/rules.ts`, `knowledge/` and any affected skill,
then bump `DOCS_READ`, the version and `CHANGELOG.md`. Run `node scripts/check-sources.mjs`.

A GitHub job (`.github/workflows/docs-watch.yml`) checks monthly and opens an issue labelled `docs-watch`.
After handling it: add new pages to `docs/watched-pages.json`, run `node scripts/watch-docs.mjs --accept`, commit.

## Working here

- pnpm only. `pnpm check` runs types, build and tests.
- `dist/` is committed: rebuild and commit it with any change in `src/`.
- This repository is public: no client sites, personal data or keys.
