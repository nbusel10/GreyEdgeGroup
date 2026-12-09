# IndexNow implementation report — greyedgegroup.com

**Status:** Implemented and regression-patched (post-workflow key check, urls-scope manifest merge, full-tree manifest FTP). Local dry-runs only; production deploy not run from this report.

**Stack:** React + Vite → prerendered `dist/` → FTP to GreenGeeks (shared `deploy.yml` for staging/production).

**Reference:** Dr. Bluma Sapir production IndexNow + Buselworks `docs/indexnow.md` / `docs/templates/indexnow/`.

## Verification key

| Field | Value |
| --- | --- |
| Key | `81036b19e6584bdca5209468b4faec98` |
| Public file | `https://greyedgegroup.com/81036b19e6584bdca5209468b4faec98.txt` (after production deploy) |
| Config | `src/indexnow.json` |

Unique to this site. Do not reuse on Christina, R. Kidds, or Bluma.

## Canonical URL count

**53** production canonical URLs from the shared SEO registry (`src/seo/registry.ts` → `src/seo-routes.json`):

- Static pages (home, approach, projects, geothermal-101, about, insights, contact, privacy, accessibility)
- Project case studies under `/projects/{slug}`
- Long-form insights under `/insights/{slug}`
- Team profiles under `/team/{slug}`

HTML fingerprints use prerender snapshots: `/` → `dist/index.html`, others → `dist/seo/{path}.html`.

## Files changed

| Path | Change |
| --- | --- |
| `public/81036b19e6584bdca5209468b4faec98.txt` | Added — ownership key |
| `src/indexnow.json` | Added — key + endpoint |
| `src/seo-routes.json` | Added — IndexNow route registry (generated) |
| `scripts/write-seo-routes.mjs` | Added — builds registry from `loadRegistry()` |
| `scripts/indexnow.mjs` | Added — Buselworks template (`--asset-normalize vite`) |
| `scripts/validate-seo.mjs` | Updated — key file + seo-routes gate |
| `package.json` | Updated — build runs `write-seo-routes`; dry-run scripts |
| `.gitignore` | Updated — IndexNow temp artifacts |
| `.github/workflows/deploy.yml` | Updated — production-only IndexNow + Bluma-safe manifest FTP |
| `.github/workflows/production.yml` | Updated — `indexnow_scope` / `indexnow_urls` inputs |
| `.github/workflows/indexnow.yml` | Added — manual verify / initial / urls / auto |
| `docs/indexnow.md` | Added — operator notes |
| `docs/indexnow-implementation-report.md` | Added — this report |
| `docs/indexnow-ftp-key-regression-report.md` | Added — Bluma FTP regression checklist |

**Unchanged on purpose:** `.github/workflows/staging.yml` (no IndexNow inputs; reusable workflow defaults `indexnow_scope=skip` and gates on `environment == production`), redirects, analytics, structured data, robots split, `dangerous-clean-slate: false`, dist-branch publish.

## Test results (local dry-run only)

| Test | Result |
| --- | --- |
| `pnpm run indexnow:dry-run` (auto, no previous manifest) | Pass — plans **53** URLs, writes `.tmp-indexnow-manifest.json`, **no API call** |
| `pnpm run indexnow:dry-run:initial` | Pass — plans **53** URLs, **no API call** |
| Second-pass auto vs temp manifest | Pass — `unchanged: 53`, `submit: (none)` |
| Key gate: missing key file | Pass — `indexnow.mjs` fails |
| Key gate: mismatched key body | Pass — `indexnow.mjs` fails |
| Staging workflow IndexNow inputs | Pass — **0** IndexNow references in `staging.yml`; deploy steps gated to production |

Note: local `dist/` used for dry-runs was a prior staging-shaped snapshot (`noindex`). IndexNow dry-runs only fingerprint HTML and do not require production robots. A CI **production** build (`SITE_ENVIRONMENT=production`) regenerates `dist/`, copies the key from `public/`, regenerates `seo-routes.json`, and runs the full `validate-seo.mjs` gate.

Live key HTTP check and live IndexNow POST were **not** run (per approval gate).

## Deployment instructions (after you approve)

1. Review the diff; approve commit/push.
2. Push so **Staging** updates as usual (**no** IndexNow). Confirm staging still `noindex` / `Disallow: /`.
3. Run **Production** with `indexnow_scope=auto` (default).
4. Confirm `https://greyedgegroup.com/81036b19e6584bdca5209468b4faec98.txt` returns HTTP 200 + exact key (plain text).
5. Confirm IndexNow step logs HTTP **200** or **202**, then `indexnow-manifest.json` appears on production.
6. Optional no-op redeploy later should log an empty submission list.
7. Troubleshooting: GitHub → Actions → **IndexNow** (`dry_run=true` until intentional live POST).

### Workflow inputs

| Input | Meaning |
| --- | --- |
| `indexnow_scope=auto` | First success bootstraps all URLs; later runs submit the diff |
| `indexnow_scope=initial` | Force every canonical URL |
| `indexnow_scope=skip` | Deploy without notifying; still advances the manifest |
| `indexnow_urls` | Optional CSV of absolute canonical URLs (overrides scope) |

Failed IndexNow keeps the previous remote manifest (`continue-on-error` + withhold new manifest) so the next production deploy retries the same URL set.

## Notes

- Manifest publish uses Bluma’s **full-tree FTP** pattern (never a one-file manifest folder).
- First site FTP excludes `**/indexnow-manifest.json` so a failed notify cannot advance the baseline.
- Fingerprints normalize Vite `/assets/*.(js|css)` content hashes.
- Staging concurrency / dist-branch publish behavior is preserved; IndexNow steps are production-only.
