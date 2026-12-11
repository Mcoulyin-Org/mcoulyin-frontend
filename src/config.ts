// Every setting of the front-end, read once from Vite env vars (.env.local, see .env.example).

export const APP_NAME: string = import.meta.env.VITE_APP_NAME || 'Qanun'

// Base URL of the API. Empty = same origin (the Vite dev proxy sends /api to the back-end).
export const API_BASE: string = import.meta.env.VITE_API_BASE || ''

// Bearer token for the task endpoints (API_KEY in the back-end's .env).
export const API_KEY: string = import.meta.env.VITE_API_KEY || ''
