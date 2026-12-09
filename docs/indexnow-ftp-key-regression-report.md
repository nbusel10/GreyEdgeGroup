# IndexNow FTP key regression report — greyedgegroup.com

Documents the Bluma-class failure mode and how this repo prevents it.

## Incident pattern (Dr. Bluma Sapir)

1. IndexNow POST returned **HTTP 202** (accepted; key validation still pending).
2. A follow-up FTP step used `local-dir: ./.indexnow-current/` containing **only** `indexnow-manifest.json`.
3. `SamKirkland/FTP-Deploy-Action` sync-deleted every server file not present locally, including `/{key}.txt` and most of production.

## Required controls (shipped here)

| Control | Implementation |
| --- | --- |
| Full-tree manifest FTP | Stage `indexnow-manifest.json` into `dist/`, then FTP with `local-dir: ./dist/` |
| Never one-file manifest folder | No workflow step sets `local-dir` to `.indexnow-current/` |
| Withhold baseline on failure | `continue-on-error` on Notify + `--hard-fail`; Publish step gated on `steps.indexnow.outcome == 'success'` |
| Post-workflow key survival | `Verify IndexNow key still public` after manifest FTP (production deploy + live manual IndexNow) |
| HTTP 202 handling | Log pending key validation; post-workflow curl confirms `/{key}.txt` is still HTTP 200 + exact key |
| `urls` scope baseline | `buildPublishableManifest` merges into previous manifest so unrelated pending URLs are not discarded |
| Staging isolation | IndexNow steps gated on `environment == production`; staging workflow passes default `skip` |

## Local verification (no live API)

Run from repo root after `pnpm build`:

```bash
pnpm run indexnow:dry-run
pnpm run indexnow:dry-run:initial
node scripts/indexnow.mjs --mode dry-run --scope auto --publish-dir ./dist --routes ./src/seo-routes.json --config ./src/indexnow.json --previous-manifest ./.tmp-indexnow-manifest.json
```

Expect the second auto pass: `unchanged: 53`, `submit: (none)`.

Workflow YAML review: confirm manifest publish steps use `local-dir: ./dist/` only.