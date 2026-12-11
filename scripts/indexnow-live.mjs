/**
 * Live production helpers for IndexNow (--live). No network I/O in unit tests.
 */

export function parseSitemapLocUrls(xml, origin) {
  const urls = [];
  const locRe = /<loc>\s*([^<]+?)\s*<\/loc>/gi;
  let match = locRe.exec(xml);
  while (match) {
    const raw = match[1].trim();
    try {
      const parsed = new URL(raw);
      if (parsed.origin !== origin) {
        match = locRe.exec(xml);
        continue;
      }
      if (parsed.search || parsed.hash) {
        match = locRe.exec(xml);
        continue;
      }
      urls.push(parsed.href);
    } catch {
      // skip invalid loc
    }
    match = locRe.exec(xml);
  }
  return [...new Set(urls)].sort();
}

export function canonicalUrlKeys(urls) {
  return new Set(urls);
}

export function matchCanonicalUrl(raw, origin, knownUrls, previousPages) {
  const parsed = new URL(raw);
  if (parsed.origin !== origin || parsed.search || parsed.hash) {
    throw new Error(`off-host or non-canonical: ${raw}`);
  }
  if (knownUrls.has(parsed.href)) return parsed.href;
  const altNoSlash = parsed.href.endsWith("/") ? parsed.href.slice(0, -1) : `${parsed.href}/`;
  if (knownUrls.has(altNoSlash)) return altNoSlash;
  if (previousPages?.[parsed.href]) return parsed.href;
  if (previousPages?.[altNoSlash]) return altNoSlash;
  throw new Error(`not on production sitemap: ${raw}`);
}

export function pathFromCanonicalUrl(url) {
  const parsed = new URL(url);
  return parsed.pathname || "/";
}