import { useEffect } from 'react'
import {
  absoluteUrl,
  pageJsonLd,
  type CreativeWorkMeta,
  type Crumb,
  type FaqEntry,
  type PersonMeta,
} from './seo'

interface PageMeta {
  title: string
  description?: string
  /** Absolute or root-relative path to a share image. */
  image?: string
  /** Preview routes and the 404 page. */
  noindex?: boolean
  /** False on the 404 page so a missing URL is not treated as canonical. */
  canonical?: boolean
  crumbs?: Crumb[]
  article?: { headline: string; description?: string }
  faqs?: FaqEntry[]
  person?: PersonMeta
  creativeWork?: CreativeWorkMeta
}

const DEFAULT_IMAGE = absoluteUrl('/images/og-greyedge.webp')

function setTag(selector: string, attr: string, value: string) {
  let el = document.head.querySelector<HTMLMetaElement | HTMLLinkElement>(selector)
  if (!el) {
    el = document.createElement(selector.startsWith('link') ? 'link' : 'meta')
    const match = selector.match(/\[(name|property|rel)="([^"]+)"\]/)
    if (match) el.setAttribute(match[1], match[2])
    document.head.appendChild(el)
  }
  el.setAttribute(attr, value)
}

function removeTag(selector: string) {
  document.head.querySelector(selector)?.remove()
}

/**
 * Per-route title, description, canonical, Open Graph, and page structured data.
 * The production build also prerenders this head into each route's HTML.
 */
export function usePageMeta({
  title,
  description,
  image,
  noindex,
  canonical = true,
  crumbs,
  article,
  faqs,
  person,
  creativeWork,
}: PageMeta) {
  const signature = JSON.stringify({
    title,
    description,
    image,
    noindex,
    canonical,
    crumbs,
    article,
    faqs,
    person,
    creativeWork,
  })

  useEffect(() => {
    const path = window.location.pathname.replace(/\/+$/, '') || '/'
    const blocked = noindex || path.startsWith('/preview-')

    document.documentElement.dataset.seoPath = path
    document.title = title
    setTag('meta[property="og:title"]', 'content', title)
    setTag('meta[name="twitter:title"]', 'content', title)
    setTag('meta[property="og:type"]', 'content', article ? 'article' : 'website')
    setTag('meta[name="robots"]', 'content', blocked ? 'noindex, nofollow' : 'index, follow')

    if (description) {
      setTag('meta[name="description"]', 'content', description)
      setTag('meta[property="og:description"]', 'content', description)
      setTag('meta[name="twitter:description"]', 'content', description)
    }

    if (canonical) {
      const url = absoluteUrl(path)
      setTag('link[rel="canonical"]', 'href', url)
      setTag('meta[property="og:url"]', 'content', url)
    } else {
      removeTag('link[rel="canonical"]')
      removeTag('meta[property="og:url"]')
    }

    const imageUrl = image ? (image.startsWith('http') ? image : absoluteUrl(image)) : DEFAULT_IMAGE
    setTag('meta[property="og:image"]', 'content', imageUrl)
    setTag('meta[name="twitter:image"]', 'content', imageUrl)
    setTag('meta[name="twitter:card"]', 'content', 'summary_large_image')

    const existing = document.getElementById('ld-page')
    if (blocked) {
      existing?.remove()
      return
    }

    const data = pageJsonLd({
      title,
      description,
      path,
      crumbs,
      image: imageUrl,
      article,
      faqs,
      person,
      creativeWork,
    })
    const script = existing ?? document.createElement('script')
    script.id = 'ld-page'
    script.setAttribute('type', 'application/ld+json')
    script.textContent = JSON.stringify(data)
    if (!existing) document.head.appendChild(script)
  }, [signature])
}
