import assert from "node:assert/strict";
import test from "node:test";
import { matchCanonicalUrl, parseSitemapLocUrls } from "./indexnow-live.mjs";

const ORIGIN = "https://example.com";

test("parseSitemapLocUrls keeps only on-origin loc URLs", () => {
  const xml = `<?xml version="1.0"?>
<urlset>
  <url><loc>https://example.com/</loc></url>
  <url><loc>https://example.com/about/</loc></url>
  <url><loc>https://staging.example.com/draft/</loc></url>
  <url><loc>https://example.com/unpublished-draft/</loc></url>
</urlset>`;
  const urls = parseSitemapLocUrls(xml, ORIGIN);
  assert.deepEqual(urls, ["https://example.com/", "https://example.com/about/", "https://example.com/unpublished-draft/"]);
  assert.equal(urls.includes("https://staging.example.com/draft/"), false);
});

test("unpublished branch path not in sitemap is refused for urls scope", () => {
  const sitemapUrls = ["https://example.com/", "https://example.com/about/"];
  const known = new Set(sitemapUrls);
  assert.throws(
    () => matchCanonicalUrl("https://example.com/not-yet-published/", ORIGIN, known, {}),
    /not on production sitemap/,
  );
});