# IndexNow for GreyEdge Group

React + Vite static FTP adaptation of the Buselworks IndexNow standard. Protocol: Buselworks `docs/indexnow.md`. Reference: Dr. Bluma Sapir.

Official docs: [https://www.indexnow.org/documentation](https://www.indexnow.org/documentation)

## Pieces on this site

| Piece | Purpose |
| --- | --- |
| `src/indexnow.json` | Unique key + API endpoint |
| `public/{key}.txt` | Ownership proof; Vite copies into `dist/` |
| `src/seo-routes.json` | Canonical route registry (from `scripts/write-seo-routes.mjs`) |
| `scripts/indexnow.mjs` | Diff, key check, POST, retries, dry-run |
| Production deploy IndexNow steps | Fetch → FTP (exclude manifest) → submit → full-tree FTP with new manifest |
| `IndexNow` workflow | Manual verify / initial / URL troubleshooting |
| `scripts/validate-seo.mjs` | Build fails if the key file is missing or mismatched |

Staging deploys never call IndexNow.

## Local testing (no live notifications)

```bash
pnpm build
pnpm run indexnow:dry-run
pnpm run indexnow:dry-run:initial
```

Optional second pass against the temp manifest (expect `submit: (none)`):

```bash
node scripts/indexnow.mjs --mode dry-run --scope auto --publish-dir ./dist --routes ./src/seo-routes.json --config ./src/indexnow.json --previous-manifest ./.tmp-indexnow-manifest.json
```

## Production usage

1. Merge and push so staging updates (no IndexNow).
2. Run **Production** with `indexnow_scope=auto`.
3. Confirm `/{key}.txt` returns HTTP 200 + exact key; IndexNow returns 200/202; then `indexnow-manifest.json` is published.
4. After manifest FTP, the workflow **post-workflow key check** must pass (regression gate for the Bluma FTP wipe).
5. Manual **IndexNow** workflow stays `dry_run=true` until an intentional live POST.

See `docs/indexnow-ftp-key-regression-report.md` for the FTP safety checklist.
