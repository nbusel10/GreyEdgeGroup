/**
 * Writes a static HTML snapshot of every indexable route so the first response
 * contains that page's text, headings, links, metadata, and structured data.
 *
 * The captured DOM is not hydrated. React's createRoot replaces #root after
 * load, because a browser-mutated tree is not hydration-compatible with this
 * app's reveal state and generated ids. A head script hides the snapshot until
 * that commit so visitors do not see two renders. With JavaScript disabled the
 * script does not run, and the written content stays visible.
 *
 * Preview routes are not snapshotted. They are omitted from the production bundle.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { preview } from 'vite'
import { chromium } from 'playwright'
import { sitemapEntries } from './routes.mjs'

const SITE = 'https://greyedgegroup.com'
const PORT = 4187
const NOT_FOUND_PATH = '/__missing-page__'
const BOOT = `<script>document.documentElement.setAttribute("data-prerender","pending")</script>
    <style>html[data-prerender="pending"] body{visibility:hidden}</style>`

function snapshotPath(route) {
  if (route === '/') return join('dist', 'index.html')
  return join('dist', 'seo', `${route.slice(1)}.html`)
}

function injectBoot(html) {
  if (html.includes('data-prerender')) return html
  return html.replace('<head>', `<head>\n    ${BOOT}`)
}

function forceStagingNoindex(html) {
  if (process.env.SITE_ENVIRONMENT !== 'staging') return html
  if (/<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/.test(html)) {
    return html.replace(
      /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/,
      '<meta name="robots" content="noindex, nofollow" />',
    )
  }
  return html.replace('<head>', '<head>\n    <meta name="robots" content="noindex, nofollow" />')
}

async function settle(page, route, { indexable }) {
  const expectedPath = route === '/' ? '/' : route.replace(/\/+$/, '')
  await page.waitForFunction(
    (path) => document.documentElement.dataset.seoPath === path,
    expectedPath,
    { timeout: 20000 },
  )
  if (indexable) await page.waitForSelector('h1', { timeout: 20000 })

  await page.evaluate(async () => {
    const height = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight)
    const step = Math.max(window.innerHeight - 80, 320)
    for (let y = 0; y < height; y += step) {
      window.scrollTo(0, y)
      await new Promise((resolve) => setTimeout(resolve, 40))
    }
    window.scrollTo(0, 0)
  })
  await page.waitForTimeout(150)
}

async function capture(page, route, { indexable }) {
  await page.goto(`http://127.0.0.1:${PORT}${route}`, { waitUntil: 'load', timeout: 30000 })
  try {
    await settle(page, route, { indexable })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    throw new Error(`${route} did not finish metadata: ${message}`)
  }

  const info = await page.evaluate(() => {
    const root = document.getElementById('root')
    const text = root?.innerText?.replace(/\s+/g, ' ').trim() ?? ''
    const links = [...document.querySelectorAll('a[href]')].map((anchor) => anchor.getAttribute('href') ?? '')
    return {
      title: document.title,
      description: document.querySelector('meta[name="description"]')?.getAttribute('content') ?? '',
      canonical: document.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? '',
      robots: document.querySelector('meta[name="robots"]')?.getAttribute('content') ?? '',
      ogTitle: document.querySelector('meta[property="og:title"]')?.getAttribute('content') ?? '',
      ogUrl: document.querySelector('meta[property="og:url"]')?.getAttribute('content') ?? '',
      h1: document.querySelector('h1')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
      jsonLd: document.getElementById('ld-page')?.textContent ?? '',
      textLength: text.length,
      internalLinks: links.filter((href) => href.startsWith('/') || href.startsWith('https://greyedgegroup.com')).length,
      emptyRoot: !root || root.childElementCount === 0,
    }
  })

  if (info.emptyRoot) throw new Error(`${route} snapshot has an empty React root`)
  if (indexable && info.textLength < 400) {
    throw new Error(`${route} snapshot has too little written content (${info.textLength} characters)`)
  }
  if (indexable && info.internalLinks < 3) {
    throw new Error(`${route} snapshot has too few internal links (${info.internalLinks})`)
  }

  if (indexable && !info.h1) throw new Error(`${route} snapshot has no h1`)
  if (!info.description) throw new Error(`${route} snapshot has no meta description`)

  if (indexable) {
    const expected = `${SITE}${route === '/' ? '/' : route}`
    if (info.canonical !== expected) {
      throw new Error(`${route} canonical is ${info.canonical || '(missing)'}, expected ${expected}`)
    }
    if (info.robots.includes('noindex')) throw new Error(`${route} is indexable but marked noindex`)
    if (info.ogTitle !== info.title) throw new Error(`${route} Open Graph title does not match the title`)
    if (info.ogUrl !== expected) throw new Error(`${route} Open Graph URL is ${info.ogUrl || '(missing)'}`)
    if (!info.jsonLd.includes('"@type":"WebPage"') && !info.jsonLd.includes('"@type": "WebPage"')) {
      throw new Error(`${route} snapshot is missing WebPage structured data`)
    }
    if (route !== '/' && !info.jsonLd.includes('BreadcrumbList')) {
      throw new Error(`${route} snapshot is missing BreadcrumbList structured data`)
    }
    if (route.startsWith('/insights/') && !info.jsonLd.includes('"Article"')) {
      throw new Error(`${route} snapshot is missing Article structured data`)
    }
    if (route === '/geothermal-101' && !info.jsonLd.includes('FAQPage')) {
      throw new Error(`${route} snapshot is missing FAQPage structured data`)
    }
    if (route.startsWith('/team/') && !info.jsonLd.includes('"Person"')) {
      throw new Error(`${route} snapshot is missing Person structured data`)
    }
    if (route.startsWith('/projects/') && !info.jsonLd.includes('CreativeWork')) {
      throw new Error(`${route} snapshot is missing CreativeWork structured data`)
    }
    if (route === '/projects/hayden' && !info.title.includes('Geothermal HVAC')) {
      throw new Error('Hayden must stay labeled as geothermal HVAC, not a thermal energy network')
    }
  } else if (!info.robots.includes('noindex')) {
    throw new Error(`${route} should be noindex`)
  }

  let html = forceStagingNoindex(injectBoot(await page.content()))
  const file = route === NOT_FOUND_PATH ? join('dist', '404.html') : snapshotPath(route)
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, html)
  return info.title
}

const server = await preview({
  preview: { port: PORT, strictPort: true, host: '127.0.0.1' },
})

const browser = await chromium.launch()
const titles = new Map()

try {
  const indexable = (await sitemapEntries()).map((entry) => entry.path).filter((route) => route !== '/')
  const jobs = [
    ...indexable.map((route) => ({ route, indexable: true })),
    { route: NOT_FOUND_PATH, indexable: false },
  ]

  const workers = 4
  let cursor = 0
  async function worker() {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.route('**/*googletagmanager.com/**', (request) => request.abort())
    await page.route('**/*google-analytics.com/**', (request) => request.abort())
    await page.route('**/*google.com/ccm/**', (request) => request.abort())
    try {
      while (cursor < jobs.length) {
        const job = jobs[cursor]
        cursor += 1
        const title = await capture(page, job.route, job)
        if (job.indexable) {
          if (titles.has(title)) {
            throw new Error(`${job.route} duplicates the title of ${titles.get(title)}: ${title}`)
          }
          titles.set(title, job.route)
        }
        console.log(`  ${job.route}`)
      }
    } finally {
      await page.close()
    }
  }

  await Promise.all(Array.from({ length: workers }, () => worker()))
  const homePage = await browser.newPage({ viewport: { width: 1280, height: 900 } })
  await homePage.emulateMedia({ reducedMotion: 'reduce' })
  await homePage.route('**/*googletagmanager.com/**', (request) => request.abort())
  await homePage.route('**/*google-analytics.com/**', (request) => request.abort())
  await homePage.route('**/*google.com/ccm/**', (request) => request.abort())
  try {
    const title = await capture(homePage, '/', { indexable: true })
    if (titles.has(title)) throw new Error(`Homepage duplicates the title of ${titles.get(title)}`)
  } finally {
    await homePage.close()
  }
  console.log(`prerender: ${jobs.length + 1} pages`)
} finally {
  await browser.close()
  await server.close()
}

// Keep a copy of the shell comment honest if the homepage snapshot dropped the org graph.
const home = await readFile('dist/index.html', 'utf8')
if (!home.includes('Thermal Energy Network Design')) {
  throw new Error('Homepage snapshot is missing the SEO title')
}
