# Contributing

## Branches

| Branch | Purpose |
|---|---|
| `main` | Released code only |
| `develop` | Integration branch for the next release |
| `feature/<name>` | New work, branched from `develop` |
| `fix/<name>` | Bug fixes, branched from `develop` |

Merge into `develop` with `git merge --no-ff` so each feature stays visible in
the history. Never commit directly to `main`.

## Commits

Use [Conventional Commits](https://www.conventionalcommits.org):
`<type>(<scope>): <summary>`

- Types: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`
- Scopes: `api`, `app`
- Keep each commit to one logical change that builds and passes its tests.

## Code rules

- Store money as an integer number of poisha. Never use floats.
- Every ledger write goes to the phone database first, then syncs.
- The client creates record IDs (UUID), so a repeated sync cannot duplicate data.
- Delete by setting `deleted_at`, so deletions can sync.
- User-visible text lives in the translation files, in Bangla and English.
