# Buselworks technical SEO and AI visibility standard

Reusable rules from the GreyEdge implementation. The canonical host, routes, and copy stay in each project.

## Rendering

- The first HTML response for every indexable URL contains that page's headings, paragraphs, links, and metadata. An empty application root is a failed build.
- Prefer build-time rendering on static hosts. Do not add a long-running Node server for shared hosting.
- Do not hydrate a browser-captured DOM unless the markup is produced by the same server render the client hydrates. If capture and hydration can diverge, keep the snapshot visible and replace the root when the bundle loads. Do not hide the snapshot while waiting for JavaScript. A slow or failed bundle must leave the written page on screen.
- Block analytics hosts during the capture step. Keep `send_page_view` false when the application sends its own page view.

## One route registry

Sitemap, prerender, `llms.txt`, and validation import the same route module. Do not scrape slugs out of source text. Include only indexable URLs. Omit previews, redirects, the 404 page, and staging hosts. Omit `lastmod` unless the content has a real modification date.

## Metadata

Every indexable route has its own title, description, self-referencing canonical, Open Graph title, description, and URL, and an absolute share image. Those values are in the initial HTML and stay correct after client navigation. The 404 page is `noindex` and has no canonical.

## Crawlers

Keep search and retrieval tokens separate from training tokens.

Allow search and retrieval explicitly: OAI-SearchBot, ChatGPT-User, Googlebot, Bingbot, Claude-SearchBot, Claude-User, PerplexityBot, Perplexity-User, Applebot.

Keep that search list separate from training and grounding tokens. Do not add a `Disallow` for a token the site's previous robots.txt already allowed, including Google-Extended, GPTBot, ClaudeBot, and Applebot-Extended, unless the change is named and approved. Google-Extended is a robots.txt token, not a separate user agent you can assume from a synthetic request. GreyEdge's published robots file allowed every unnamed crawler, so those four tokens stay allowed.

`robots.txt` cannot override a firewall 403. Test with documented user-agent strings and label those tests as simulated. Do not report that a vendor crawled the site unless the request came from that vendor's published network.

Do not `Disallow` a URL whose only removal method is `noindex`. A blocked URL is never recrawled, so the `noindex` is never seen. Leave retired preview URLs crawlable and return `noindex` or a real 404.

Development previews are excluded from the production bundle. Staging sends `noindex` and `Disallow: /`, and its host rules do not redirect it to production.

## Structured data

Use Schema.org types the page actually supports: Organization, WebSite, WebPage, Service, BreadcrumbList, Person, Article, CreativeWork, and FAQPage only for questions visible in the HTML. Connect them with stable `@id` values. Do not invent dates, addresses, credentials, outcomes, or a custom project type. Do not treat valid structured data as a promise of rich results.

## llms.txt

A short index of who the organization is and which URLs explain the work. It does not replace crawlable HTML.

## Build gate

The production build fails if any indexable snapshot is missing written content, an H1, unique metadata, the correct canonical, structured data, or internal links; if the sitemap disagrees with the registry; if a preview leaks into the bundle; or if staging is left indexable.

## Redirects

On the canonical host, redirect HTTP to HTTPS, www to the apex, and `/index.html` to `/`. Preserve the path and query string. Unknown URLs return 404 with the branded page. Do not send unknown URLs to the homepage. Other domains are a separate host change and are not edited from the canonical site's rewrite rules.

A legacy URL that still has a page returns 301 to that page's path. Place those rules after host canonicalization and before the unknown-URL rule, so a file or the 404 catch-all cannot claim them. Keep each target a path, so a staging host is not sent to production, and preserve the query string. One hop on the canonical host must land on the URL that returns 200. A retired URL with no current page stays on the branded 404. Do not recreate it and do not send it to the homepage. Leave redirect sources out of the sitemap. GreyEdge's biography map is in `public/.htaccess`. The build checks that map, and it checks that retired biographies and `/presentations.html` are not redirected.
