import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import Header from './components/Header'
import Footer from './components/Footer'
import Analytics from './components/Analytics'
import ScrollToTop from './components/ScrollToTop'
import ScrollIndicator from './components/ScrollIndicator'
import Home from './pages/Home'
import Approach from './pages/Approach'
import Projects from './pages/Projects'
import ProjectDetail from './pages/ProjectDetail'
import Geothermal101 from './pages/Geothermal101'
import About from './pages/About'
import TeamMemberPage from './pages/TeamMember'
import Insights from './pages/Insights'
import InsightDetail from './pages/InsightDetail'
import Contact from './pages/Contact'
import Privacy from './pages/Privacy'
import Accessibility from './pages/Accessibility'
import NotFound from './pages/NotFound'

/** Development-only drafts. Vite removes the import when this is a production build. */
const PreviewHome = import.meta.env.DEV ? lazy(() => import('./pages/PreviewHome')) : null
const PreviewLessons = import.meta.env.DEV ? lazy(() => import('./pages/PreviewLessons')) : null
const PreviewProcess = import.meta.env.DEV ? lazy(() => import('./pages/PreviewProcess')) : null
const PreviewServices = import.meta.env.DEV ? lazy(() => import('./pages/PreviewServices')) : null
const PreviewAtlIcons = import.meta.env.DEV ? lazy(() => import('./pages/PreviewAtlIcons')) : null
const PreviewWordmark = import.meta.env.DEV ? lazy(() => import('./pages/PreviewWordmark')) : null
const PreviewHero = import.meta.env.DEV ? lazy(() => import('./pages/PreviewHero')) : null
const PreviewYear = import.meta.env.DEV ? lazy(() => import('./pages/PreviewYear')) : null
const PreviewTens101 = import.meta.env.DEV ? lazy(() => import('./pages/PreviewTens101')) : null
const PreviewTens101Short = import.meta.env.DEV ? lazy(() => import('./pages/PreviewTens101Short')) : null
const PreviewLoopConcepts = import.meta.env.DEV ? lazy(() => import('./pages/PreviewLoopConcepts')) : null
const PreviewHomeLoop = import.meta.env.DEV ? lazy(() => import('./pages/PreviewHomeLoop')) : null
const PreviewFaq = import.meta.env.DEV ? lazy(() => import('./pages/PreviewFaq')) : null

export default function App() {
  return (
    <div className="flex min-h-screen flex-col bg-ge-offwhite font-body text-ge-black">
      <ScrollToTop />
      <Analytics />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:bg-ge-black focus:px-5 focus:py-3 focus:font-body focus:text-xs focus:uppercase focus:tracking-widest focus:text-white"
      >
        Skip to content
      </a>
      <Header />
      <main id="main" className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          {PreviewHome && (
            <Route path="/preview-home" element={<Suspense fallback={null}><PreviewHome /></Suspense>} />
          )}
          {PreviewLessons && (
            <Route path="/preview-lessons" element={<Suspense fallback={null}><PreviewLessons /></Suspense>} />
          )}
          {PreviewProcess && (
            <Route path="/preview-process" element={<Suspense fallback={null}><PreviewProcess /></Suspense>} />
          )}
          {PreviewServices && (
            <Route path="/preview-services" element={<Suspense fallback={null}><PreviewServices /></Suspense>} />
          )}
          {PreviewAtlIcons && (
            <Route path="/preview-atl-icons" element={<Suspense fallback={null}><PreviewAtlIcons /></Suspense>} />
          )}
          {PreviewWordmark && (
            <Route path="/preview-wordmark" element={<Suspense fallback={null}><PreviewWordmark /></Suspense>} />
          )}
          {PreviewHero && (
            <Route path="/preview-hero" element={<Suspense fallback={null}><PreviewHero /></Suspense>} />
          )}
          {PreviewYear && (
            <Route path="/preview-year" element={<Suspense fallback={null}><PreviewYear /></Suspense>} />
          )}
          {PreviewTens101 && (
            <Route path="/preview-tens-101" element={<Suspense fallback={null}><PreviewTens101 /></Suspense>} />
          )}
          {PreviewTens101Short && (
            <Route path="/preview-tens-101-short" element={<Suspense fallback={null}><PreviewTens101Short /></Suspense>} />
          )}
          {PreviewLoopConcepts && (
            <Route path="/preview-loop-concepts" element={<Suspense fallback={null}><PreviewLoopConcepts /></Suspense>} />
          )}
          {PreviewHomeLoop && (
            <Route path="/preview-home-loop" element={<Suspense fallback={null}><PreviewHomeLoop /></Suspense>} />
          )}
          {PreviewFaq && (
            <Route path="/preview-faq" element={<Suspense fallback={null}><PreviewFaq /></Suspense>} />
          )}
          <Route path="/approach" element={<Approach />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/projects/:slug" element={<ProjectDetail />} />
          <Route path="/geothermal-101" element={<Geothermal101 />} />
          <Route path="/about" element={<About />} />
          <Route path="/team/:slug" element={<TeamMemberPage />} />
          <Route path="/insights" element={<Insights />} />
          <Route path="/insights/:slug" element={<InsightDetail />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/accessibility" element={<Accessibility />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
      <ScrollIndicator />
    </div>
  )
}
