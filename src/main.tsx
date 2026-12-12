import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

const isTreeDemo =
  import.meta.env.DEV && new URLSearchParams(window.location.search).get('tree-demo') === '1'
const TreeDemoPreview = isTreeDemo ? lazy(() => import('./components/tree/TreeDemoPreview.tsx')) : null

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {TreeDemoPreview ? (
      <Suspense fallback={null}>
        <TreeDemoPreview />
      </Suspense>
    ) : (
      <App />
    )}
  </StrictMode>,
)
