import { lazy, Suspense, useEffect } from 'react'
import { Route, Routes, Link, useLocation } from 'react-router-dom'
import { Header } from '@/components/Header'
import { useT } from '@/hooks/useT'
const Home = lazy(() => import('@/pages/Home'))
const Catalog = lazy(() => import('@/pages/Catalog'))
const AnimeDetail = lazy(() => import('@/pages/AnimeDetail'))
const MyLists = lazy(() => import('@/pages/MyLists'))
const Recommendations = lazy(() => import('@/pages/Recommendations'))

export default function App() {
  const t = useT()
  const { pathname } = useLocation()
  useEffect(() => {
    document.documentElement.lang = t.lang
  }, [t.lang])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return (
    <>
      <Header />
      <main>
        <Suspense
          fallback={
            <div role="status" className="feedback min-h-screen">
              {t.ui('loading')}
            </div>
          }
        >
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/catalog" element={<Catalog />} />
            <Route path="/anime/:id" element={<AnimeDetail key={pathname} />} />
            <Route path="/my-lists" element={<MyLists />} />
            <Route path="/recommendations" element={<Recommendations />} />
            <Route
              path="*"
              element={
                <div className="feedback min-h-screen">
                  404 · {t.notFound}
                  <Link className="btn-primary" to="/">
                    {t.nav.home}
                  </Link>
                </div>
              }
            />
          </Routes>
        </Suspense>
      </main>
    </>
  )
}
