import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { AppShell } from './components/layout/app-shell'
import { BuilderPortalPage } from './pages/builder-portal-page'

const HitlStagingPage = lazy(() => import('./pages/hitl-staging-page').then((m) => ({ default: m.HitlStagingPage })))
const ShowcasePage = lazy(() => import('./pages/showcase-page').then((m) => ({ default: m.ShowcasePage })))

function ViewerFallback() {
  return (
    <div className="fixed inset-0 flex items-center justify-center">
      <p className="eyebrow">Loading the residence…</p>
    </div>
  )
}

export function App() {
  return (
    <Suspense fallback={<ViewerFallback />}>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/" element={<BuilderPortalPage />} />
          <Route path="/staging/:slug" element={<HitlStagingPage />} />
          <Route path="/showcase/:slug" element={<ShowcasePage />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
