import { lazy, Suspense, useEffect, useRef } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import Nav from './site/Nav'
import RouteMeta from './site/RouteMeta'
import Hero from './site/Hero'
import LiveNetwork from './site/LiveNetwork'
import Tour from './site/Tour'
import Releases from './site/Releases'
import Promises from './site/Promises'
import Press from './site/Press'
import Maker from './site/Maker'
import SupportSection from './site/SupportSection'
import Footer from './site/Footer'
import ScrollProgress from './components/ScrollProgress'
import LangSuggest from './site/LangSuggest'
import { normalizePath, stripLang } from './i18n/routes'
// Pages other than the home page load on demand. `loaders` lets the entry point fetch the right one *before*
// hydrating, so a prerendered page is never swapped for a loading placeholder.
const loaders = {
  '/design': () => import('./site/DesignSystem'),
  '/privacy': () => import('./pages/Privacy'),
  '/privacy-app': () => import('./pages/PrivacyApp'),
  '/terms': () => import('./pages/Terms'),
  '/contact': () => import('./pages/Contact'),
  '/trip': () => import('./pages/Trip'),
  '*': () => import('./pages/NotFound'),
}
const page = (path) => lazy(loaders[path])
const DesignSystem = page('/design')
const Privacy = page('/privacy')
const PrivacyApp = page('/privacy-app')
const Terms = page('/terms')
const Contact = page('/contact')
const Trip = page('/trip')
const NotFound = page('*')

/** Start loading the code for a language-less path (e.g. "/privacy"); resolves when it is ready. The home page's lazy part is the radar map. */
// eslint-disable-next-line react-refresh/only-export-components
export const preloadRoute = (path) => (path === '/' ? import('./site/Radar') : (loaders[path] ?? loaders['*'])())

function Home() {
  return (
    <main id="main" tabIndex={-1}>
      <Hero />
      <Tour />
      <Releases />
      <LiveNetwork />
      <Promises />
      <Press />
      <Maker />
      <SupportSection />
    </main>
  )
}

// New page -> top. A hash link (also from another page) -> that section.
function ScrollToTop() {
  const location = useLocation()
  const path = stripLang(location.pathname) // switching language keeps the scroll position
  const { hash } = location
  const lastPath = useRef(null)
  useEffect(() => {
    // Only the hash changed (a link to a section of the page we are already on): the browser scrolls there by itself,
    // smoothly. Doing it here too would cancel that animation and make the page jump.
    const samePage = lastPath.current === path
    lastPath.current = path
    if (samePage) return
    // Arriving (first load, or another page): jump, don't glide, where a long animated scroll would be disorienting.
    const target = hash.length > 1 ? document.getElementById(hash.slice(1)) : null
    if (!target) { window.scrollTo({ top: 0, behavior: 'instant' }); return }
    target.scrollIntoView({ behavior: 'instant' })
    // parts above may still change height for a moment (the phone map): land again, unless the visitor moved first
    const again = setTimeout(() => target.scrollIntoView({ behavior: 'instant' }), 700)
    const stop = () => clearTimeout(again)
    const inputs = ['touchstart', 'wheel', 'keydown']
    inputs.forEach((e) => window.addEventListener(e, stop, { once: true, passive: true }))
    return () => { stop(); inputs.forEach((e) => window.removeEventListener(e, stop)) }
  }, [path, hash])
  return null
}

export default function App() {
  // routes are written without the language prefix: "/en/privacy" is matched as "/privacy"
  const location = useLocation()
  const routed = { ...location, pathname: normalizePath(stripLang(location.pathname)) }
  // a shared trip is opened by somebody waiting for a train, not visiting the website: no menu, no offers
  const bare = routed.pathname === '/trip'
  return (
    <div style={{ position: 'relative' }}>
      {!bare && <ScrollProgress />}
      <ScrollToTop />
      <RouteMeta />
      {!bare && <LangSuggest />}
      {!bare && <Nav />}
      <Suspense fallback={<div style={{ minHeight: '70vh' }} />}>
      <Routes location={routed}>
        <Route path="/" element={<Home />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/privacy-app" element={<PrivacyApp />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/trip" element={<Trip />} />
        <Route path="/design" element={<DesignSystem />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      </Suspense>
      {!bare && <Footer />}
    </div>
  )
}
