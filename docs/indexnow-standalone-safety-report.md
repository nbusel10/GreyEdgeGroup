# IndexNow standalone safety report — Grey Edge Group

Date: 2026-12-11. **No commit, push, deploy, or live IndexNow POST.** Biography redirects **not touched.**

## Changes

- `scripts/indexnow.mjs`: `--live` mode (`--asset-normalize vite`).
- `.github/workflows/indexnow.yml`: live-only; FTP PUT to `/greyedgegroup.com/`.
- Safety checker + unit tests.

## Production IndexNow

`.github/workflows/production.yml` IndexNow **unchanged**.

## Local dry-run

```powershell
node scripts/indexnow.mjs --live --mode dry-run --scope auto --routes src/seo-routes.json --config src/indexnow.json --asset-normalize vite --skip-key-check
```