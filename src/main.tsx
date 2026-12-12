import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// /?tree opens the scenario-tree dev page in development; production builds drop it.
const Root =
  import.meta.env.DEV && new URLSearchParams(window.location.search).has('tree')
    ? lazy(() => import('./components/tree/TreeDevPage'))
    : App

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense>
      <Root />
    </Suspense>
  </StrictMode>,
)
