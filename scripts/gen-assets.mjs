/**
 * Generates build-time static assets that depend on site content:
 *   public/sitemap.xml            every route, including project and team slugs
 *   public/images/og-greyedge.webp  the social share card
 *
 * Runs automatically as part of `pnpm build`.
 */
import { writeFile } from 'node:fs/promises'
import sharp from 'sharp'
import { loadRegistry } from './load-registry.mjs'

const SITE = 'https://greyedgegroup.com'

async function writeGenerated(registry) {
  const routes = registry.indexableRoutes()

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes
  .map(
    (r) =>
      `  <url>\n    <loc>${SITE}${r.path === '/' ? '/' : r.path}</loc>\n    <priority>${r.priority}</priority>\n  </url>`,
  )
  .join('\n')}
</urlset>
`
  await writeFile('public/sitemap.xml', xml)
  console.log(`  sitemap.xml — ${routes.length} routes`)
}

async function llms(registry) {
  await writeFile('public/llms.txt', registry.llmsText())
  console.log('  llms.txt')
}

/**
 * Share card. Built from the real logo asset rather than rendered text, because the
 * display font isn't guaranteed to be installed wherever this runs.
 */
async function ogImage() {
  const W = 1200
  const H = 630
  const accentY = 470

  const photo = await sharp('public/images/site/hero-district.webp')
    .resize(W, H, { fit: 'cover', position: 'centre' })
    .toBuffer()

  const scrim = Buffer.from(
    `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="0.55" y2="1">
          <stop offset="0%" stop-color="#14171A" stop-opacity="0.97"/>
          <stop offset="60%" stop-color="#14171A" stop-opacity="0.92"/>
          <stop offset="100%" stop-color="#14171A" stop-opacity="0.80"/>
        </linearGradient>
      </defs>
      <rect width="${W}" height="${H}" fill="url(#g)"/>
      <rect x="80" y="${accentY}" width="120" height="5" fill="#426255"/>
    </svg>`,
  )

  const logo = await sharp('public/images/brand/logo-white-v2.webp').resize({ width: 520 }).toBuffer()
  const logoHeight = (await sharp(logo).metadata()).height ?? 180
  const logoTop = Math.max(48, accentY - 36 - logoHeight)

  await sharp(photo)
    .composite([
      { input: scrim, top: 0, left: 0 },
      { input: logo, top: logoTop, left: 80 },
    ])
    .webp({ quality: 88 })
    .toFile('public/images/og-greyedge.webp')

  console.log(`  og-greyedge.webp — ${W}x${H}`)
}

console.log('Generating static assets')
const registry = await loadRegistry()
await writeGenerated(registry)
await llms(registry)
await ogImage()
