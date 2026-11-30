# thegreyedge.com redirect plan

Do not change DNS, nameservers, or Microsoft 365 records as part of the site deploy. `thegreyedge.com` is not served by the GreyEdge Apache rules. Those rules only match `greyedgegroup.com`.

Checked on 29 November 2026 with a normal browser user agent, without following redirects:

| URL | Status | Notes |
| --- | --- | --- |
| `https://thegreyedge.com/` | 301 | Location: `https://greyedgegroup.com` (homepage only) |
| `https://thegreyedge.com/approach` | 404 | Different host. Body is a plain "Not Found" page. |
| `https://www.thegreyedge.com/` | 404 | Fastly "Site Not Found" page. |
| `https://thegreyedge.com/robots.txt` | 404 | `Server: awselb/2.0`, `Wafrule: 5` |

The current host has no sitemap and no per-page content. Public GreyEdge URLs already use the same paths on `https://greyedgegroup.com` (`/approach`, `/projects`, `/projects/aspen`, `/geothermal-101`, `/about`, `/insights`, `/insights/pumping-energy`, `/team/matthew-garlick`, `/contact`, `/privacy`, `/accessibility`). No separate legacy permalink map is published on `thegreyedge.com`.

When the host that answers `thegreyedge.com` can be edited, add one path-preserving rule for both the apex and `www`:

`https://thegreyedge.com/<path>?<query>` → `301` → `https://greyedgegroup.com/<path>?<query>`

The homepage redirect should keep a trailing slash on the canonical origin (`https://greyedgegroup.com/`). Do not point `www` at the Fastly parking page. Leave email and nameserver records alone.

The old WordPress import source, `https://thegreyedge.buselmeier.com`, is a staging copy. It is not this redirect. Do not point the public domain at it.
