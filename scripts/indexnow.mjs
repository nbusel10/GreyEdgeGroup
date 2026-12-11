/**
 * IndexNow helper template for Buselworks sites.
 *
 * Official protocol: https://www.indexnow.org/documentation
 * Endpoint: https://api.indexnow.org/indexnow
 * Standards: docs/indexnow.md (Buselworks repo)
 *
 * Local default is dry-run (no live notifications). CI production deploy
 * passes --mode submit after the site is uploaded.
 *
 * The production fingerprint manifest must advance only after a successful
 * IndexNow attempt (or an explicit skip). That way a failed submission is
 * retried automatically on the next production deploy.
 *
 * Buselworks marketing site (Next.js static export):
 * - Default --asset-normalize next (strip /_next/static/ chunk hashes)
 * - Canonical URLs keep trailing slashes to match trailingSlash: true
 *
 * Usage:
 *   node scripts/indexnow.mjs --mode dry-run --scope auto --publish-dir ./out --routes ./src/seo-routes.json --config ./src/indexnow.json --asset-normalize next
 *   node scripts/indexnow.mjs --mode submit --scope urls --urls https://buselworks.com/about/ --publish-dir ./out --routes ./src/seo-routes.json --config ./src/indexnow.json --asset-normalize next
 *   node scripts/indexnow.mjs --mode dry-run --scope auto --live --routes ./src/seo-routes.json --config ./src/indexnow.json --asset-normalize next
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  canonicalUrlKeys,
  matchCanonicalUrl,
  parseSitemapLocUrls,
  pathFromCanonicalUrl,
} from "./indexnow-live.mjs";

const KEY_PATTERN = /^[a-zA-Z0-9-]{8,128}$/;
const DEFAULT_ENDPOINT = "https://api.indexnow.org/indexnow";
const MAX_RETRIES = 4;
const BASE_DELAY_MS = 1500;

function usage(message) {
  if (message) console.error(message);
  console.error(`Usage: node scripts/indexnow.mjs [options]

Options:
  --mode dry-run|submit          dry-run never calls IndexNow (default: dry-run)
  --scope auto|initial|urls      auto diffs vs previous manifest (default: auto)
  --urls <csv>                   absolute canonical URLs for --scope urls
  --publish-dir <path>           built site directory (required unless --live)
  --live                         fingerprint live production HTML from sitemap (standalone workflow)
  --origin <url>                 production origin (optional if --routes provides origin)
  --routes <path>                JSON route registry { origin, pages:[{path,file}] }
  --config <path>                JSON { key, endpoint? } (required)
  --previous-manifest <path>     manifest from the last successful IndexNow deploy
  --write-manifest <path>        write the current page fingerprint manifest
  --endpoint <url>               override API endpoint
  --asset-normalize <vite|next|none>  strip churny asset hashes (default: next)
  --skip-key-check               do not fetch the live key file
  --require-key-check            fetch and validate the live key file even in dry-run
  --verify-key-only              fetch and validate the live key file, then exit
  --publishable                  with --write-manifest, merge baseline for --scope urls
  --soft-fail                    exit 0 after logging IndexNow/API failures
  --hard-fail                    exit non-zero on IndexNow/API failures (CI manifest gate)
`);
  process.exit(2);
}

function parseArgs(argv) {
  const options = {
    mode: "dry-run",
    scope: "auto",
    urls: [],
    publishDir: null,
    live: false,
    originCli: null,
    routesPath: null,
    configPath: null,
    previousManifest: null,
    writeManifest: null,
    endpoint: null,
    assetNormalize: "vite",
    skipKeyCheck: false,
    requireKeyCheck: false,
    verifyKeyOnly: false,
    publishable: false,
    softFail: null,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = argv[i + 1];
    switch (arg) {
      case "--mode":
        if (!next || !["dry-run", "submit"].includes(next)) usage(`Invalid --mode ${next ?? ""}`);
        options.mode = next;
        i += 1;
        break;
      case "--scope":
        if (!next || !["auto", "initial", "urls"].includes(next)) usage(`Invalid --scope ${next ?? ""}`);
        options.scope = next;
        i += 1;
        break;
      case "--urls":
        if (!next) usage("--urls requires a comma-separated list");
        options.urls = next
          .split(",")
          .map((value) => value.trim())
          .filter(Boolean);
        i += 1;
        break;
      case "--publish-dir":
        if (!next) usage("--publish-dir requires a path");
        options.publishDir = resolve(process.cwd(), next);
        i += 1;
        break;
      case "--live":
        options.live = true;
        break;
      case "--origin":
        if (!next) usage("--origin requires a URL");
        options.originCli = next.replace(/\/$/, "");
        i += 1;
        break;
      case "--routes":
        if (!next) usage("--routes requires a path");
        options.routesPath = resolve(process.cwd(), next);
        i += 1;
        break;
      case "--config":
        if (!next) usage("--config requires a path");
        options.configPath = resolve(process.cwd(), next);
        i += 1;
        break;
      case "--previous-manifest":
        if (!next) usage("--previous-manifest requires a path");
        options.previousManifest = resolve(process.cwd(), next);
        i += 1;
        break;
      case "--write-manifest":
        if (!next) usage("--write-manifest requires a path");
        options.writeManifest = resolve(process.cwd(), next);
        i += 1;
        break;
      case "--endpoint":
        if (!next) usage("--endpoint requires a URL");
        options.endpoint = next;
        i += 1;
        break;
      case "--asset-normalize":
        if (!next || !["vite", "next", "none"].includes(next)) usage(`Invalid --asset-normalize ${next ?? ""}`);
        options.assetNormalize = next;
        i += 1;
        break;
      case "--skip-key-check":
        options.skipKeyCheck = true;
        break;
      case "--require-key-check":
        options.requireKeyCheck = true;
        break;
      case "--verify-key-only":
        options.verifyKeyOnly = true;
        break;
      case "--publishable":
        options.publishable = true;
        break;
      case "--soft-fail":
        options.softFail = true;
        break;
      case "--hard-fail":
        options.softFail = false;
        break;
      case "--help":
      case "-h":
        usage();
        break;
      default:
        usage(`Unknown argument: ${arg}`);
    }
  }

  if (!options.configPath) usage("--config is required");
  if (options.verifyKeyOnly) {
    if (!options.routesPath && !options.originCli) usage("--verify-key-only requires --routes or --origin");
  } else if (options.live) {
    if (!options.routesPath && !options.originCli) usage("--live requires --routes or --origin");
  } else {
    if (!options.routesPath) usage("--routes is required");
    if (!options.publishDir) usage("--publish-dir is required");
  }

  if (options.softFail === null) {
    // Local submit defaults to soft-fail. CI production uses --hard-fail so the
    // workflow can withhold the new manifest and retry on the next deploy.
    options.softFail = options.mode === "submit";
  }

  return options;
}

function assertKey(key) {
  if (!KEY_PATTERN.test(key)) {
    throw new Error(`IndexNow key is invalid. Expected 8-128 chars [a-zA-Z0-9-], got "${key}"`);
  }
}

function hostFromOrigin(origin) {
  return new URL(origin).host;
}

function normalizeKeyBody(raw) {
  return raw.replace(/^\uFEFF/, "").trim();
}

function assertPlainKeyBody(body, expectedKey, source) {
  if (/<!DOCTYPE|<html[\s>]|<head[\s>]|<body[\s>]/i.test(body)) {
    throw new Error(`IndexNow key at ${source} looks like an HTML fallback page`);
  }
  if (body !== expectedKey) {
    throw new Error(`IndexNow key content mismatch at ${source}`);
  }
}

function fingerprintHtml(html, assetNormalize) {
  let normalized = html.replace(/\r\n/g, "\n");
  if (assetNormalize === "vite") {
    // Ignore Vite content hashes so pure asset renames do not force a resubmit.
    normalized = normalized.replace(/\/assets\/[A-Za-z0-9._-]+?\.(js|css)/g, "/assets/FILE.$1");
  } else if (assetNormalize === "next") {
    normalized = normalized
      .replace(/\/_next\/static\/[^"'\\s]+/g, "/_next/static/FILE")
      .replace(/\/_next\/image\?[^"'\\s]+/g, "/_next/image?FILE");
  }
  return createHash("sha256").update(normalized).digest("hex");
}

function pageUrl(origin, path) {
  return `${origin}${path}`;
}

async function fetchProductionSitemapUrls(origin) {
  const base = origin.replace(/\/$/, "");
  const sitemapUrl = `${base}/sitemap.xml`;
  const response = await fetch(sitemapUrl, {
    headers: {
      accept: "application/xml,text/xml,*/*;q=0.8",
      "user-agent": "BuselworksIndexNow/1.0",
    },
    redirect: "follow",
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch ${sitemapUrl}: HTTP ${response.status}`);
  }
  const xml = await response.text();
  const urls = parseSitemapLocUrls(xml, origin);
  if (!urls.length) {
    throw new Error(`No on-origin <loc> URLs in ${sitemapUrl}`);
  }
  console.log(`Loaded ${urls.length} URL(s) from live sitemap ${sitemapUrl}`);
  return urls;
}

async function readLivePages(origin, sitemapUrls, assetNormalize) {
  const pages = {};
  for (const url of sitemapUrls) {
    const parsed = new URL(url);
    if (parsed.origin !== origin) {
      throw new Error(`Refusing off-origin sitemap URL: ${url}`);
    }
    const response = await fetch(url, {
      headers: {
        accept: "text/html,application/xhtml+xml,*/*;q=0.8",
        "user-agent": "BuselworksIndexNow/1.0",
      },
      redirect: "follow",
    });
    if (!response.ok) {
      throw new Error(`Failed to fetch live HTML ${url}: HTTP ${response.status}`);
    }
    const contentType = (response.headers.get("content-type") || "").toLowerCase();
    if (!contentType.includes("html")) {
      throw new Error(`Live fetch ${url} returned non-HTML content-type: ${contentType}`);
    }
    const html = await response.text();
    const path = pathFromCanonicalUrl(url);
    pages[url] = {
      path,
      file: `(live)${path}`,
      fingerprint: fingerprintHtml(html, assetNormalize),
    };
  }
  return pages;
}

function readCurrentPages(publishDir, seo, assetNormalize) {
  const pages = {};
  for (const page of seo.pages) {
    const filePath = join(publishDir, page.file);
    if (!existsSync(filePath)) {
      throw new Error(`Missing built page ${page.file} in ${publishDir}`);
    }
    const html = readFileSync(filePath, "utf8");
    const url = pageUrl(seo.origin, page.path);
    pages[url] = {
      path: page.path,
      file: page.file,
      fingerprint: fingerprintHtml(html, assetNormalize),
    };
  }
  return pages;
}

function buildManifest(pages, origin, key) {
  return {
    generatedAt: new Date().toISOString(),
    origin,
    key,
    pages,
  };
}

/** For --scope urls after a successful submit: advance only submitted URLs; keep prior fingerprints for the rest. */
function buildPublishablePages(currentPages, previousManifest, scope, submittedUrls) {
  if (scope !== "urls") {
    return currentPages;
  }

  const previousPages = previousManifest?.pages ?? {};
  const submitted = new Set(submittedUrls);
  const pages = { ...previousPages };

  for (const url of submitted) {
    if (currentPages[url]) {
      pages[url] = currentPages[url];
    } else {
      delete pages[url];
    }
  }

  return pages;
}

function loadPreviousManifest(path) {
  if (!path) return null;
  if (!existsSync(path)) {
    console.warn(`Previous IndexNow manifest not found at ${path}`);
    return null;
  }
  return JSON.parse(readFileSync(path, "utf8"));
}

function diffPages(currentPages, previousManifest) {
  const previousPages = previousManifest?.pages ?? {};
  const added = [];
  const updated = [];
  const deleted = [];
  const unchanged = [];

  for (const [url, page] of Object.entries(currentPages)) {
    const prior = previousPages[url];
    if (!prior) added.push(url);
    else if (prior.fingerprint !== page.fingerprint) updated.push(url);
    else unchanged.push(url);
  }

  for (const url of Object.keys(previousPages)) {
    if (!currentPages[url]) deleted.push(url);
  }

  return { added, updated, deleted, unchanged };
}

function normalizeProductionUrl(raw, origin) {
  const parsed = new URL(raw);
  if (parsed.origin !== origin || parsed.search || parsed.hash) {
    throw new Error(`off-host or non-canonical: ${raw}`);
  }
  let path = parsed.pathname;
  // Match Next.js trailingSlash: true canonicals used on this site.
  if (!path || path === "/") return `${origin}/`;
  if (!path.endsWith("/")) path = `${path}/`;
  return `${origin}${path}`;
}

function resolveSubmission(options, currentPages, previousManifest, origin, knownSitemapUrls = null) {
  const sitemapKeys = knownSitemapUrls ? canonicalUrlKeys(knownSitemapUrls) : null;
  if (options.scope === "initial") {
    return {
      reason: "initial submission of every canonical sitemap URL",
      urls: Object.keys(currentPages).sort(),
      diff: diffPages(currentPages, previousManifest),
    };
  }

  if (options.scope === "urls") {
    if (!options.urls.length) usage("--scope urls requires --urls");
    const normalized = [];
    const bad = [];
    for (const raw of options.urls) {
      try {
        const url = options.live
          ? matchCanonicalUrl(raw, origin, sitemapKeys ?? canonicalUrlKeys(Object.keys(currentPages)), previousManifest?.pages)
          : normalizeProductionUrl(raw, origin);
        if (!currentPages[url] && !(previousManifest?.pages?.[url])) {
          bad.push(raw);
          continue;
        }
        normalized.push(url);
      } catch {
        bad.push(raw);
      }
    }
    if (bad.length) {
      throw new Error(
        `Refusing non-canonical or off-host URLs: ${bad.join(", ")}. Only production canonical pages from the live sitemap or route registry (or previously deployed canonical URLs being deleted) are allowed.`,
      );
    }
    return {
      reason: "manual URL list",
      urls: [...new Set(normalized)].sort(),
      diff: diffPages(currentPages, previousManifest),
    };
  }

  if (!previousManifest) {
    return {
      reason: "no previous successful IndexNow manifest; submitting every canonical sitemap URL",
      urls: Object.keys(currentPages).sort(),
      diff: diffPages(currentPages, previousManifest),
    };
  }

  const diff = diffPages(currentPages, previousManifest);
  const urls = [...diff.added, ...diff.updated, ...diff.deleted].sort();
  return {
    reason: "diff against last successful IndexNow production deploy",
    urls,
    diff,
  };
}

function sleep(ms) {
  return new Promise((resolvePromise) => setTimeout(resolvePromise, ms));
}

async function verifyKeyFile({ origin, key, endpointHost }) {
  const keyUrl = `${origin}/${key}.txt`;
  console.log(`Verifying IndexNow key file at ${keyUrl}`);
  const response = await fetch(keyUrl, {
    headers: {
      accept: "text/plain, text/*;q=0.9,*/*;q=0.1",
      "user-agent": `BuselworksIndexNow/1.0 (+${endpointHost})`,
    },
    redirect: "follow",
  });

  if (response.status !== 200) {
    throw new Error(`Key file HTTP ${response.status} at ${keyUrl} (expected 200)`);
  }

  const contentType = (response.headers.get("content-type") || "").toLowerCase();
  if (contentType.includes("text/html")) {
    throw new Error(`Key file returned HTML content-type (${contentType}) at ${keyUrl}`);
  }

  const body = normalizeKeyBody(await response.text());
  assertPlainKeyBody(body, key, keyUrl);
  console.log("Key file returned HTTP 200 with the exact plain-text key.");
  return keyUrl;
}

async function submitUrls({ endpoint, host, key, keyLocation, urls }) {
  const payload = {
    host,
    key,
    keyLocation,
    urlList: urls,
  };

  let attempt = 0;
  while (true) {
    attempt += 1;
    console.log(`Submitting ${urls.length} URL(s) to ${endpoint} (attempt ${attempt})`);
    let response;
    try {
      response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "content-type": "application/json; charset=utf-8",
          "user-agent": "BuselworksIndexNow/1.0",
        },
        body: JSON.stringify(payload),
      });
    } catch (error) {
      if (attempt > MAX_RETRIES) throw error;
      const delay = BASE_DELAY_MS * 2 ** (attempt - 1);
      console.warn(`Network error: ${error.message}. Retrying in ${delay}ms`);
      await sleep(delay);
      continue;
    }

    const text = await response.text();
    const status = response.status;

    if (status === 200 || status === 202) {
      if (status === 202) {
        console.log(
          `IndexNow accepted submission with HTTP 202 (pending key validation)${text ? `: ${text}` : ""}`,
        );
        console.log(
          "HTTP 202 does not prove key validation finished. Confirm the live key file after the workflow completes.",
        );
      } else {
        console.log(`IndexNow accepted submission with HTTP 200${text ? `: ${text}` : ""}`);
      }
      return { status, body: text };
    }

    if (status === 429 && attempt <= MAX_RETRIES) {
      const retryAfter = Number(response.headers.get("retry-after"));
      const delay = Number.isFinite(retryAfter) && retryAfter > 0
        ? retryAfter * 1000
        : BASE_DELAY_MS * 2 ** (attempt - 1);
      console.warn(`HTTP 429 rate limited. Retrying in ${delay}ms`);
      await sleep(delay);
      continue;
    }

    if ((status >= 500 || status === 408) && attempt <= MAX_RETRIES) {
      const delay = BASE_DELAY_MS * 2 ** (attempt - 1);
      console.warn(`HTTP ${status}. Retrying in ${delay}ms${text ? ` (${text})` : ""}`);
      await sleep(delay);
      continue;
    }

    throw new Error(`IndexNow rejected submission with HTTP ${status}${text ? `: ${text}` : ""}`);
  }
}

function writeManifestFile(path, manifest) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`Wrote IndexNow manifest to ${path}`);
}

function printPlan(plan) {
  console.log(`IndexNow plan: ${plan.reason}`);
  console.log(`  added:     ${plan.diff.added.length}`);
  console.log(`  updated:   ${plan.diff.updated.length}`);
  console.log(`  deleted:   ${plan.diff.deleted.length}`);
  console.log(`  unchanged: ${plan.diff.unchanged.length}`);
  if (!plan.urls.length) {
    console.log("  submit:    (none)");
    return;
  }
  console.log("  submit:");
  for (const url of plan.urls) console.log(`    - ${url}`);
}

function resolveOrigin(options, seoOrigin) {
  const origin = (options.originCli || seoOrigin || "").replace(/\/$/, "");
  if (!origin) {
    throw new Error("Production origin is required (--origin or routes.origin)");
  }
  return origin;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const indexnow = JSON.parse(readFileSync(options.configPath, "utf8"));
  const seo = options.routesPath ? JSON.parse(readFileSync(options.routesPath, "utf8")) : null;
  const endpoint = options.endpoint || indexnow.endpoint || DEFAULT_ENDPOINT;

  if (seo && !seo.origin) {
    throw new Error(`Routes file ${options.routesPath} must include { origin, ... }`);
  }
  if (seo && !options.live && !Array.isArray(seo.pages)) {
    throw new Error(`Routes file ${options.routesPath} must include { origin, pages:[{path,file}] }`);
  }

  assertKey(indexnow.key);

  const origin = resolveOrigin(options, seo?.origin);
  const host = hostFromOrigin(origin);

  if (options.verifyKeyOnly) {
    await verifyKeyFile({ origin, key: indexnow.key, endpointHost: host });
    return;
  }

  let currentPages;
  let sitemapUrls = null;

  if (options.live) {
    console.log(`Using LIVE production content from ${origin} (not local build).`);
    sitemapUrls = await fetchProductionSitemapUrls(origin);
    currentPages = await readLivePages(origin, sitemapUrls, options.assetNormalize);
  } else {
    const keyFile = join(options.publishDir, `${indexnow.key}.txt`);
    if (!existsSync(keyFile)) {
      throw new Error(
        `Built key file missing at ${keyFile}. Place ${indexnow.key}.txt in the public/static root so the build copies it.`,
      );
    }
    const builtKey = normalizeKeyBody(readFileSync(keyFile, "utf8"));
    assertPlainKeyBody(builtKey, indexnow.key, keyFile);
    currentPages = readCurrentPages(options.publishDir, { ...seo, origin }, options.assetNormalize);
  }

  const previousManifest = loadPreviousManifest(options.previousManifest);
  const plan = resolveSubmission(options, currentPages, previousManifest, origin, sitemapUrls);

  printPlan(plan);

  if (options.writeManifest) {
    const pagesForManifest = options.publishable
      ? buildPublishablePages(currentPages, previousManifest, options.scope, plan.urls)
      : currentPages;
    const manifest = buildManifest(pagesForManifest, origin, indexnow.key);
    writeManifestFile(options.writeManifest, manifest);
    if (options.publishable && options.scope === "urls") {
      console.log(
        `Publishable manifest: merged baseline; advanced fingerprints for ${plan.urls.length} submitted URL(s) only.`,
      );
    }
  }
  const keyLocation = `${origin}/${indexnow.key}.txt`;

  if (!plan.urls.length) {
    console.log("Nothing to submit.");
    return;
  }

  if (options.mode === "dry-run") {
    if (!options.skipKeyCheck && options.requireKeyCheck) {
      await verifyKeyFile({ origin, key: indexnow.key, endpointHost: host });
    } else {
      console.log("Dry-run: skipping live key check and IndexNow API call.");
    }
    console.log(
      `Dry-run payload would POST to ${endpoint}: host=${host}, key=${indexnow.key}, urls=${plan.urls.length}`,
    );
    return;
  }

  if (!options.skipKeyCheck) {
    try {
      await verifyKeyFile({ origin, key: indexnow.key, endpointHost: host });
    } catch (error) {
      console.error(`IndexNow key verification failed: ${error.message}`);
      if (options.softFail) {
        console.error("Soft-fail enabled: website deploy is considered successful; IndexNow was skipped.");
        process.exitCode = 0;
        return;
      }
      process.exitCode = 1;
      return;
    }
  }

  try {
    await submitUrls({
      endpoint,
      host,
      key: indexnow.key,
      keyLocation,
      urls: plan.urls,
    });
  } catch (error) {
    console.error(`IndexNow submission failed: ${error.message}`);
    if (options.softFail) {
      console.error("Soft-fail enabled: website deploy is considered successful despite IndexNow failure.");
      process.exitCode = 0;
      return;
    }
    process.exitCode = 1;
  }
}

const isCli =
  process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isCli) {
  main().catch((error) => {
    console.error(error.message || error);
    process.exit(1);
  });
}

export { parseSitemapLocUrls, matchCanonicalUrl };
