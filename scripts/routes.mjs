/**
 * Indexable paths for the sitemap and the prerender step.
 * The list is the shared registry, loaded from the content modules.
 */
import { loadRegistry } from './load-registry.mjs'

export async function sitemapEntries() {
  const { indexableRoutes } = await loadRegistry()
  return indexableRoutes()
}
