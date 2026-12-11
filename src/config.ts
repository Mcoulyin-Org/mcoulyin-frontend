// Every setting of the front-end, read once from Vite env vars (.env.local, see .env.example).

// The product name is not chosen yet: it lives here only, so a rename is one variable.
export const APP_NAME: string = import.meta.env.VITE_APP_NAME || 'Legal Workbench'

// Mock mode answers from src/api/mock.ts, with no back-end. On by default until the UI is wired.
export const USE_MOCK: boolean = (import.meta.env.VITE_API_MOCK ?? '1') !== '0'

// Base URL of the API. Empty = same origin (the Vite dev proxy sends /api to the back-end).
export const API_BASE: string = import.meta.env.VITE_API_BASE || ''

// Bearer token for the task endpoints (API_KEY in the back-end's .env). Local demo only: anything
// in a VITE_ variable ends up in the browser bundle.
export const API_KEY: string = import.meta.env.VITE_API_KEY || ''
