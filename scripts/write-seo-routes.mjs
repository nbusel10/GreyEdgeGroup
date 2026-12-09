/**
 * Writes src/seo-routes.json for IndexNow from the shared route registry.
 * Snapshot file paths match scripts/prerender.mjs / validate-seo.mjs.
 */
import { writeFileSync } from 'node:fs'
import { loadRegistry } from './load-registry.mjs'

function snapshotFile(routePath) {
  if (routePath === '/') return 'index.html'
  return `seo/${routePath.slice(1)}.html`
}

const { indexableRoutes, SITE_URL } = await loadRegistry()
const origin = SITE_URL || 'https://greyedgegroup.com'
const pages = indexableRoutes().map((route) => ({
  path: route.path,
  file: snapshotFile(route.path),
}))

const registry = { origin, pages }
writeFileSync('src/seo-routes.json', `${JSON.stringify(registry, null, 2)}\n`)
console.log(`Wrote src/seo-routes.json (${pages.length} canonical pages)`)
