import { lazy, Suspense, useLayoutEffect, useRef } from 'react'
import { Link, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { BookOpen, MapPinOff } from 'lucide-react'
import { Header, Footer } from './components/SiteChrome.jsx'
import { BookDetails, Discover, Home } from './pages.jsx'
import { Reader } from './Reader.jsx'
import { Shelf } from './Shelf.jsx'
import { StorageNotice } from './components/LibraryActions.jsx'
import { LibraryProvider } from './library.jsx'
import { usePageTitle } from './page-title.js'
import { adminPath } from './admin/paths.js'

const AdminApp = lazy(() => import('./admin/AdminApp.jsx'))

function PageNavigation() {
  const { pathname } = useLocation()
  const previous = useRef(pathname)

  useLayoutEffect(() => {
    const main = document.querySelector('main')
    if (!main?.matches('.reader-main')) window.scrollTo(0, 0)
    if (previous.current !== pathname) main?.focus({ preventScroll: true })
    previous.current = pathname
  }, [pathname])

  return null
}

function SiteLayout() {
  return (
    <>
      <a className="skip-link" href="#main-content">跳到主要内容</a>
      <Header />
      <main id="main-content" tabIndex={-1} className="site-main">
        <div className="container site-notice"><StorageNotice /></div>
        <Outlet />
      </main>
      <Footer />
    </>
  )
}

function ReadingSite() {
  return <LibraryProvider><Outlet /></LibraryProvider>
}

export function NotFound({ title = '这个页面找不到了', to = '/discover', action = '返回书库' }) {
  usePageTitle(title)
  return (
    <section className="container missing-page">
      <div className="empty-icon"><MapPinOff size={27} aria-hidden="true" /></div>
      <h1>{title}</h1>
      <Link className="button button-primary" to={to}><BookOpen size={17} aria-hidden="true" />{action}</Link>
    </section>
  )
}

export function App() {
  return (
    <>
      <PageNavigation />
      <Routes>
        <Route path={`${adminPath}/*`} element={<Suspense fallback={<p className="sr-only" role="status">正在载入站点管理…</p>}><AdminApp /></Suspense>} />
        <Route element={<ReadingSite />}>
          <Route path="read/:bookId/:chapterNumber" element={<Reader />} />
          <Route path="read/local" element={<Reader />} />
          <Route element={<SiteLayout />}>
            <Route index element={<Home />} />
            <Route path="discover" element={<Discover />} />
            <Route path="shelf" element={<Shelf />} />
            <Route path="book/:bookId" element={<BookDetails />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Route>
      </Routes>
    </>
  )
}
