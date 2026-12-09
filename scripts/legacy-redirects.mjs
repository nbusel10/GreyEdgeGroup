/**
 * Legacy biography redirects live in public/.htaccess. The build fails when
 * that map drifts, a retired URL is redirected, or a rule sits after the
 * unknown-URL catch-all.
 */
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

/** Source path, destination path. Destinations are current team profiles. */
export const legacyBiographyRedirects = [
  ['/bios/garry.html', '/team/garry-sexton'],
  ['/bios/john.html', '/team/john-mclennan'],
  ['/bios/richard.html', '/team/richard-b-white'],
  ['/bios/roshan.html', '/team/roshan-revankar'],
  ['/bios/garen.html', '/team/garen-ewbank'],
  ['/bios/paul.html', '/team/paul-bony'],
  ['/bios/delaini.html', '/team/delaini-moss-marriott'],
  ['/bios/megan.html', '/team/megan-lim'],
  ['/bios/mark.html', '/team/mark-smith'],
  ['/bios/matthew.html', '/team/matthew-garlick'],
  ['/bios/cary.html', '/team/cary-smith'],
  ['/bios/bill.html', '/team/bill-odonnell'],
  ['/bios/jaiden.html', '/team/jaiden-marriott'],
  ['/bios/stephen-hamstra.html', '/team/stephen-hamstra'],
]

/** No current page. These must keep falling through to the branded 404. */
export const retiredLegacyUrls = [
  '/bios/duane.html',
  '/bios/don.html',
  '/bios/jerry.html',
  '/presentations.html',
]

function ruleLine(from, to) {
  const pattern = from.slice(1).replaceAll('.', '\\.')
  return `RewriteRule ^${pattern}/?$ ${to} [R=301,L]`
}

export function assertLegacyRedirects(htaccess, indexablePaths) {
  const fileGate = htaccess.indexOf('RewriteCond %{REQUEST_FILENAME} -f')
  const catchAll = htaccess.indexOf('RewriteRule ^ - [R=404,L]')
  if (fileGate < 0) throw new Error('.htaccess is missing the real-file short circuit')
  if (catchAll < 0) throw new Error('.htaccess is missing the unknown-URL 404 rule')
  if (fileGate > catchAll) throw new Error('The 404 rule is ahead of the real-file short circuit')

  const rules = htaccess.split('\n').filter((line) => /^\s*RewriteRule\b/.test(line))
  for (const [from, to] of legacyBiographyRedirects) {
    const line = ruleLine(from, to)
    const at = htaccess.indexOf(line)
    if (at < 0) throw new Error(`Missing 301 ${from} -> ${to}`)
    if (at > fileGate) throw new Error(`${from} is redirected after the real-file short circuit`)
    if (at > catchAll) throw new Error(`${from} is redirected after the 404 rule`)
    if (to === '/' || to === '') throw new Error(`${from} points at the homepage`)
    if (!indexablePaths.includes(to)) throw new Error(`${to} is not an indexable route`)
    const copies = rules.filter((rule) => rule.includes(line.slice('RewriteRule '.length)))
    if (copies.length !== 1) throw new Error(`${from} is declared ${copies.length} times`)
  }

  for (const retired of retiredLegacyUrls) {
    const stem = retired.slice(1)
    if (rules.some((rule) => rule.includes(stem))) {
      throw new Error(`${retired} must stay a 404, not a redirect`)
    }
  }

  for (const rule of rules) {
    if (!rule.includes('^bios/') && !rule.includes('presentations')) continue
    if (!rule.includes('[R=301,L]')) throw new Error(`Legacy rule is not a 301: ${rule.trim()}`)
    if (/\s\/\s/.test(rule) || rule.includes('https://greyedgegroup.com/ ')) {
      throw new Error(`Legacy rule sends the request to the homepage: ${rule.trim()}`)
    }
  }
}

async function main() {
  const htaccess = await readFile('public/.htaccess', 'utf8')
  const { loadRegistry } = await import('./load-registry.mjs')
  const { indexableRoutes } = await loadRegistry()
  assertLegacyRedirects(
    htaccess,
    indexableRoutes().map((route) => route.path),
  )
  console.log(
    `legacy redirects: ${legacyBiographyRedirects.length} biography 301s, ${retiredLegacyUrls.length} retired URLs left as 404`,
  )
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main()
}
