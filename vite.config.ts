import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// The back-end API (qanun-backend, `make dev` or uvicorn) is proxied under /api, so the
// browser sees one origin in development. VITE_API_PROXY points it elsewhere.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd())
  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      proxy: { '/api': env.VITE_API_PROXY || 'http://localhost:8000' },
    },
  }
})
