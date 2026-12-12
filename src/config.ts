// Every setting of the front-end, read once from Vite env vars (.env.local, see .env.example).

export const APP_NAME: string = import.meta.env.VITE_APP_NAME || 'Qanun'

// Base URL of the API. Empty = same origin (the Vite dev proxy sends /api to the back-end).
export const API_BASE: string = import.meta.env.VITE_API_BASE || ''

// Bearer token for the task endpoints (API_KEY in the back-end's .env).
export const API_KEY: string = import.meta.env.VITE_API_KEY || ''

// "1" answers POST /interview/next from the fictional demo script (src/fixtures/tree-demo.ts)
// instead of the back-end, until the endpoint lands. Never set it for a demo build.
export const INTERVIEW_MOCK: boolean = import.meta.env.VITE_INTERVIEW_MOCK === '1'

// The home input opens the scenario tree; "0" brings back the chat thread instead.
export const SCENARIO_TREE: boolean = import.meta.env.VITE_SCENARIO_TREE !== '0'
