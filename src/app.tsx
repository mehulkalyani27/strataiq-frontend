import { Route, Routes } from 'react-router-dom'
import { AppShell } from './components/layout/app-shell'
import { BuilderPortalPage } from './pages/builder-portal-page'
import { HitlStagingPage } from './pages/hitl-staging-page'
import { ShowcasePage } from './pages/showcase-page'

export function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<BuilderPortalPage />} />
        <Route path="/staging/:slug" element={<HitlStagingPage />} />
        <Route path="/showcase/:slug" element={<ShowcasePage />} />
      </Route>
    </Routes>
  )
}
