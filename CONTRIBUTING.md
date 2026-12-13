# Contributing

## Setup

```bash
pnpm install
pnpm check                        # types, build, tests (tests need Node 22.18 or newer)
node scripts/check-sources.mjs    # every rule's source page still exists
```

`dist/groundseo.mjs` is committed so users have nothing to install. Run `pnpm build` and commit it with any change in `src/`.

## Adding a check

1. Add a rule in `src/rules.ts` with a source URL and an honest level:
   `required` only if the documentation states a requirement; `observation` if a person has to judge.
2. Write the check, and a test with a small local page in `test/`.
3. Describe it in your own words. Do not paste documentation text.

## Ground rules

- No scraping of Google Search results.
- No invented scores or thresholds presented as Google's.
- No real client sites, personal data or keys in code, tests or issues.
