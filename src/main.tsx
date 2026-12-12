import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// Scenario-tree dev pages, in development only; production builds drop them.
// /?tree: the flows harness. /?tree-demo=1: the canvas, list and compare preview.
const params = new URLSearchParams(window.location.search)
const Root = !import.meta.env.DEV
  ? App
  : params.get('tree-demo') === '1'
    ? lazy(() => import('./components/tree/TreeDemoPreview.tsx'))
    : params.has('tree')
      ? lazy(() => import('./components/tree/TreeDevPage'))
      : App

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense fallback={null}>
      <Root />
    </Suspense>
  </StrictMode>,
)
