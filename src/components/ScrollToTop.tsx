import { useEffect, type MouseEvent } from 'react'
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom'
import { phases } from '../content/process'
import { leadershipHashTarget } from '../lib/leadershipHash'
import { serviceHashTarget } from '../lib/serviceItemId'

/** Top-row process phases scroll to the full timeline so every circle stays in view. */
const processTimelineScrollIds = new Set(phases.slice(0, 3).map((p) => p.id))

/**
 * Section anchors that scroll with a fixed header offset instead of scrollIntoView.
 * `faq` is the question heading. The questions block is taller than the viewport, and
 * scrollIntoView then aligns the bottom of that block.
 */
const headerOffsetScrollIds = new Set(['process-timeline', 'services-head', 'leadership-head', 'faq'])

function scrollTargetId(hashId: string) {
  if (processTimelineScrollIds.has(hashId)) return 'process-timeline'
  if (hashId === 'services' || serviceHashTarget(`#${hashId}`)) return 'services-head'
  if (hashId === 'leadership' || leadershipHashTarget(`#${hashId}`)) return 'leadership-head'
  return hashId
}

function headerOffsetFor(targetId: string) {
  if (targetId === 'services-head' || targetId === 'leadership-head' || targetId === 'faq') {
    const header = document.querySelector('header')
    if (header) return header.getBoundingClientRect().height
    return window.matchMedia('(min-width: 1024px)').matches ? 72 : 64
  }
  return window.matchMedia('(min-width: 1024px)').matches ? 96 : 88
}

function alignTo(el: HTMLElement, id: string) {
  if (headerOffsetScrollIds.has(id)) {
    const top = el.getBoundingClientRect().top + window.scrollY - headerOffsetFor(id)
    // The two-argument form ignores `scroll-behavior: smooth` on <html>. A smooth
    // scroll loses to the browser scrolling a focused footer or menu link into view.
    window.scrollTo(0, Math.max(0, top))
    return
  }
  const root = document.documentElement
  const previous = root.style.scrollBehavior
  root.style.scrollBehavior = 'auto'
  el.scrollIntoView({ block: 'start' })
  root.style.scrollBehavior = previous
}

/**
 * Scroll to a hash target. Mouse clicks on header and footer links must not leave
 * those links focused — the browser then scrolls the link into view, which for a
 * footer link is the bottom of the page.
 */
export function scrollToHash(hash: string) {
  const id = scrollTargetId(hash.slice(1))
  let frames = 0
  let repeats = 0
  let raf = 0

  const step = () => {
    const el = document.getElementById(id)
    if (!(el instanceof HTMLElement)) {
      if (frames++ < 30) raf = requestAnimationFrame(step)
      return
    }
    const active = document.activeElement
    if (active instanceof HTMLElement && active !== el && active.closest('header, footer')) {
      active.blur()
    }
    if (el.tabIndex < 0) el.focus({ preventScroll: true })
    alignTo(el, id)
    if (repeats++ < 5) raf = requestAnimationFrame(step)
  }

  raf = requestAnimationFrame(step)
  return () => cancelAnimationFrame(raf)
}

/** Keep a mouse click from focusing a header or footer link before hash scrolling. */
export function hashLinkProps(to: string, after?: () => void) {
  return {
    onMouseDown: (e: MouseEvent) => {
      if (e.button !== 0) return
      e.preventDefault()
    },
    onClick: () => {
      after?.()
      const split = to.indexOf('#')
      if (split < 0) return
      const path = to.slice(0, split)
      const nextHash = to.slice(split)
      if (path === window.location.pathname && nextHash === window.location.hash) {
        scrollToHash(nextHash)
      }
    },
  }
}

/**
 * Router-level scroll management. Jumps to the top on a new route, or to the anchored
 * section when the URL carries a hash — including when arriving from another page,
 * where the target element doesn't exist until after the new page paints.
 *
 * Back/forward (POP) restores the saved scroll position for that history entry.
 * Positions are recorded on scroll (not effect cleanup) so a route change does not
 * overwrite the previous entry with the new page's scrollY.
 * Refresh ignores a leftover hash so a mid-page dropdown click does not pin reload
 * to that section.
 */

let lastKey = ''
let reloadHandled = false
const scrollPositions = new Map<string, number>()

function documentNavigationType() {
  const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
  return nav?.type ?? 'navigate'
}

export default function ScrollToTop() {
  const { pathname, hash, key: locationKey } = useLocation()
  const navigate = useNavigate()
  const navType = useNavigationType()

  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
  }, [])

  // Record while this history entry is active. Do not write on mount — that would
  // overwrite a saved POP target with the outgoing page's scrollY.
  useEffect(() => {
    const onScroll = () => {
      scrollPositions.set(locationKey, window.scrollY)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [locationKey])

  useEffect(() => {
    const key = `${pathname}${hash}`
    const reload = documentNavigationType() === 'reload'

    if (reload && !reloadHandled) {
      reloadHandled = true
      if (hash) navigate(`${pathname}${window.location.search}`, { replace: true })
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
      lastKey = pathname
      return
    }

    if (lastKey === key) return
    lastKey = key

    let cancel = () => {}

    if (navType === 'POP') {
      const y = scrollPositions.get(locationKey)
      if (y != null) {
        const raf = requestAnimationFrame(() => {
          window.scrollTo(0, y)
        })
        cancel = () => cancelAnimationFrame(raf)
      } else if (hash) {
        cancel = scrollToHash(hash)
      } else {
        window.scrollTo(0, 0)
      }
    } else if (!hash) {
      window.scrollTo(0, 0)
    } else {
      cancel = scrollToHash(hash)
    }

    return cancel
  }, [pathname, hash, locationKey, navigate, navType])

  return null
}
