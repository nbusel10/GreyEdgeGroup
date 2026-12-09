/**
 * Fails the build when a public snapshot is an empty shell, points at the
 * homepage, or drifts from the route registry.
 */
import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { parse } from 'node-html-parser'
import { loadRegistry } from './load-registry.mjs'
import { assertLegacyRedirects, legacyBiographyRedirects, retiredLegacyUrls } from './legacy-redirects.mjs'

const SITE = 'https://greyedgegroup.com'
const staging = process.env.SITE_ENVIRONMENT === 'staging'

function snapshotFile(route) {
  if (route === '/') return join('dist', 'index.html')
  return join('dist', 'seo', `${route.slice(1)}.html`)
}

function fail(message) {
  throw new Error(message)
}

const { indexableRoutes, longformInsights } = await loadRegistry()
const routes = indexableRoutes()
const sitemap = await readFile('dist/sitemap.xml', 'utf8')
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1])
const expectedLocs = routes.map((route) => (route.path === '/' ? `${SITE}/` : `${SITE}${route.path}`))

if (locs.length !== expectedLocs.length || locs.some((loc, index) => loc !== expectedLocs[index])) {
  fail(`Sitemap does not match the route registry (${locs.length} URLs, expected ${expectedLocs.length})`)
}
for (const [from] of legacyBiographyRedirects) {
  if (locs.some((loc) => loc.endsWith(from))) fail(`Sitemap includes legacy biography ${from}`)
}
for (const retired of retiredLegacyUrls) {
  if (locs.some((loc) => loc.endsWith(retired))) fail(`Sitemap includes retired URL ${retired}`)
}
const htaccess = await readFile('dist/.htaccess', 'utf8')
try {
  assertLegacyRedirects(
    htaccess,
    routes.map((route) => route.path),
  )
} catch (error) {
  fail(error instanceof Error ? error.message : String(error))
}
if (sitemap.includes('<lastmod>')) fail('Sitemap must not stamp every URL with a build date')
if (sitemap.includes('/preview-') || sitemap.includes('staging.greyedgegroup.com')) {
  fail('Sitemap includes a preview or staging URL')
}
if (sitemap.includes('/insights/thermal-highway') || sitemap.includes('/insights/tens-basics')) {
  fail('Sitemap includes a redirect-only insight')
}

const titles = new Map()
const descriptions = new Map()
for (const route of routes) {
  const html = await readFile(snapshotFile(route.path), 'utf8')
  const doc = parse(html)
  const root = doc.querySelector('#root')
  const text = (root?.text || '').replace(/\s+/g, ' ').trim()
  const title = doc.querySelector('title')?.text?.trim() ?? ''
  const description = doc.querySelector('meta[name="description"]')?.getAttribute('content') ?? ''
  const canonical = doc.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? ''
  const robots = doc.querySelector('meta[name="robots"]')?.getAttribute('content') ?? ''
  const h1 = doc.querySelector('h1')?.text?.replace(/\s+/g, ' ').trim() ?? ''
  const links = doc.querySelectorAll('a[href]').map((anchor) => anchor.getAttribute('href') ?? '')
  const jsonLd = doc.querySelector('#ld-page')?.text ?? ''
  const expected = route.path === '/' ? `${SITE}/` : `${SITE}${route.path}`
  if (!root || root.childNodes.length === 0) fail(`${route.path} has an empty React root`)
  if (!html.includes('data-snapshot')) fail(`${route.path} snapshot can be hidden from a failed JavaScript load`)
  if (html.includes('data-prerender') || html.includes('html[data-prerender')) {
    fail(`${route.path} snapshot hides the page until JavaScript runs`)
  }
  if (text.length < 400) fail(`${route.path} HTML has too little text (${text.length})`)
  if (!h1) fail(`${route.path} HTML has no h1`)
  if (!title || !description) fail(`${route.path} HTML is missing metadata`)
  if (titles.has(title)) fail(`${route.path} duplicates the title of ${titles.get(title)}`)
  if (descriptions.has(description)) fail(`${route.path} duplicates the description of ${descriptions.get(description)}`)
  titles.set(title, route.path)
  descriptions.set(description, route.path)
  if (links.filter((href) => href.startsWith('/') || href.startsWith(SITE)).length < 3) {
    fail(`${route.path} HTML has too few internal links`)
  }
  if (!jsonLd.includes('WebPage')) fail(`${route.path} HTML is missing WebPage structured data`)
  if (staging) {
    if (!robots.includes('noindex')) fail(`${route.path} staging snapshot is indexable`)
  } else if (robots.includes('noindex')) {
    fail(`${route.path} is marked noindex`)
    if (canonical !== expected) fail(`${route.path} canonical is ${canonical || '(missing)'}`)
  } else if (canonical !== expected) {
    fail(`${route.path} canonical is ${canonical || '(missing)'}`)
  }
  if (route.path !== '/' && canonical === `${SITE}/`) fail(`${route.path} canonical points at the homepage`)
  if (jsonLd.includes('22 Thermal') || jsonLd.includes('250+')) {
    fail(`${route.path} structured data uses an unconfirmed statistic`)
  }
}

const geothermal = await readFile(snapshotFile('/geothermal-101'), 'utf8')
if (!geothermal.includes('Does it work in cold climates?')) {
  fail('Geothermal 101 hides a FAQ answer from the static HTML')
}
if ((geothermal.match(/<details\b/g) || []).length < 8) {
  fail('Geothermal 101 expandable answers are not available without JavaScript')
}

const notFound = parse(await readFile('dist/404.html', 'utf8'))
const notFoundRobots = notFound.querySelector('meta[name="robots"]')?.getAttribute('content') ?? ''
if (!notFoundRobots.includes('noindex')) fail('404 page is missing noindex')
if (notFound.querySelector('link[rel="canonical"]')) fail('404 page must not declare a canonical URL')

const robots = await readFile('dist/robots.txt', 'utf8')
if (staging) {
  if (!/Disallow:\s*\//.test(robots)) fail('Staging robots.txt must disallow crawling')
} else {
  for (const token of [
    'OAI-SearchBot',
    'ChatGPT-User',
    'Googlebot',
    'Bingbot',
    'Claude-SearchBot',
    'Claude-User',
    'PerplexityBot',
    'Perplexity-User',
    'Applebot',
  ]) {
    const block = robots.split(/(?=User-agent:)/).find((part) => part.startsWith(`User-agent: ${token}`))
    if (!block || !/Allow:\s*\//.test(block) || /Disallow:\s*\//.test(block)) {
      fail(`robots.txt does not allow the search crawler ${token}`)
    }
  }
  for (const token of ['GPTBot', 'Google-Extended', 'ClaudeBot', 'Applebot-Extended']) {
    const block = robots.split(/(?=User-agent:)/).find((part) => part.startsWith(`User-agent: ${token}`))
    if (block && /Disallow:\s*\//.test(block)) {
      fail(`robots.txt newly blocks ${token}, which the previous policy allowed`)
    }
  }
  if (robots.includes('Disallow: /preview-')) {
    fail('robots.txt must not block preview URLs, or a noindex response cannot be seen')
  }
}

const llms = await readFile('dist/llms.txt', 'utf8')
if (!llms.includes('Thermal Utility Master Planners')) fail('llms.txt is missing the company positioning')
if (!llms.includes(`${SITE}/geothermal-101`)) fail('llms.txt is missing Geothermal 101')
if ((llms.match(/1000\+|22 specialists|250\+ years/g) || []).length) {
  fail('llms.txt must not introduce unconfirmed statistics')
}

const assets = await readdir('dist/assets')
const scripts = assets.filter((name) => name.endsWith('.js'))
for (const name of scripts) {
  const source = await readFile(join('dist', 'assets', name), 'utf8')
    if (source.includes('TEMPORARY review route') || source.includes('preview-atl-icons')) {
      fail(`Production bundle ${name} still contains a development preview`)
    }
}

const insightRoutes = routes.filter((route) => route.kind === 'insight')
const projectRoutes = routes.filter((route) => route.kind === 'project')
const teamRoutes = routes.filter((route) => route.kind === 'team')
if (insightRoutes.length !== longformInsights.length) fail('Insight route count drifted from the content collection')
if (projectRoutes.length < 16) fail(`Expected every project route, found ${projectRoutes.length}`)
if (teamRoutes.length !== 15) fail(`Expected 15 team profiles, found ${teamRoutes.length}`)

const indexnow = JSON.parse(await readFile('src/indexnow.json', 'utf8'))
if (!/^[a-zA-Z0-9-]{8,128}$/.test(indexnow.key || '')) fail('src/indexnow.json key is missing or invalid')
const keyFile = join('dist', `${indexnow.key}.txt`)
try {
  const body = (await readFile(keyFile, 'utf8')).replace(/^\uFEFF/, '').trim()
  if (body !== indexnow.key) fail(`IndexNow key file content mismatch in ${keyFile}`)
  if (/<!DOCTYPE|<html[\s>]|<head[\s>]|<body[\s>]/i.test(body)) fail(`IndexNow key file ${keyFile} looks like HTML`)
} catch {
  fail(`Missing IndexNow key file ${keyFile}`)
}

const seoRoutes = JSON.parse(await readFile('src/seo-routes.json', 'utf8'))
if (seoRoutes.origin !== SITE) fail(`seo-routes.json origin must be ${SITE}`)
if (!Array.isArray(seoRoutes.pages) || seoRoutes.pages.length !== routes.length) {
  fail(`seo-routes.json page count ${seoRoutes.pages?.length ?? 0} does not match ${routes.length} indexable pages`)
}

console.log(`seo: ${routes.length} indexable pages, sitemap and snapshots match`)
