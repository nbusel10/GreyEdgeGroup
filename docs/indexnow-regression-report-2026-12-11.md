# IndexNow regression report — The GreyEdge Group

**Executed:** 2026-12-11. No commit, push, deploy, biography redirects unchanged, no live IndexNow POST.

## Tests performed and results

| Test | Result |
| --- | --- |
| `node scripts/check-indexnow-standalone-safety.mjs` | **PASS** |
| `node --test scripts/indexnow-live.test.mjs` | **PASS** (2/2) |
| Live `--live` dry-run (`scope auto`, `--asset-normalize vite`) | **PASS** — **53** URLs from production sitemap |
| Production key live vs repo | **PASS** |
| Reusable `production.yml` → `deploy.yml` IndexNow (local build) | **PASS** |
| Workflow mutex | **PASS** (corrected) — `indexnow.yml` → `deploy-production` (matches `deploy-${{ inputs.environment }}` for production) |

## Live canonical URL count

**53** (`https://greyedgegroup.com/sitemap.xml`)

## Workflow safety verification

Standalone: no `pnpm build`, no FTP-Deploy-Action, manifest PUT to `/greyedgegroup.com/` only.

## Files changed (this regression pass)

`docs/indexnow-regression-report-2026-12-11.md`, `.github/workflows/indexnow.yml`

## Recommended next steps

None before operator approval.