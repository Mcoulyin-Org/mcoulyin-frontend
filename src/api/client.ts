// The API calls the UI makes against the Qanun back-end.

import { API_BASE, API_KEY } from '../config'
import { ApiError } from './errors'
import type { HistoryMessage, PassageView, TaskInput, TaskResult, TraceStep } from './types'

export { ApiError }

/**
 * Sent with every API call. A free ngrok tunnel answers browser requests without it with its own
 * HTML warning page (no CORS headers), which the browser blocks and the UI reports as offline.
 */
export const TUNNEL_HEADERS: Record<string, string> = { 'ngrok-skip-browser-warning': '1' }

/**
 * Run a task: `onStep` gets each step as the agent adds it, then the result resolves.
 * `history` is the chat so far (oldest first), so a follow-up question or brief keeps its context.
 */
export async function runTask(
  input: TaskInput,
  onStep: (step: TraceStep) => void,
  signal?: AbortSignal,
  history: HistoryMessage[] = [],
): Promise<TaskResult> {
  const headers: Record<string, string> = { ...TUNNEL_HEADERS, Accept: 'text/event-stream' }
  if (API_KEY) headers.Authorization = `Bearer ${API_KEY}`
  let response: Response
  if (input.kind === 'document') {
    const form = new FormData()
    form.append('file', input.file)
    if (input.instruction) form.append('instruction', input.instruction)
    if (history.length) form.append('history', JSON.stringify(history))
    if (input.facts?.length) form.append('facts', JSON.stringify(input.facts))
    if (input.passages?.length) form.append('passages', JSON.stringify(input.passages))
    response = await fetch(`${API_BASE}/api/v1/tasks/document`, {
      method: 'POST',
      headers,
      body: form,
      signal,
    })
  } else {
    const { kind, facts, passages, ...rest } = input
    void kind
    // A scenario tree leaf sends its facts and passages; plain tasks send neither.
    const body = { ...rest, ...(facts?.length ? { facts } : {}), ...(passages?.length ? { passages } : {}) }
    response = await fetch(`${API_BASE}/api/v1/tasks`, {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify(history.length ? { ...body, history } : body),
      signal,
    })
  }
  if (!response.ok || !response.body) throw await apiError(response)
  return readEvents(response.body, onStep)
}

/** A passage, its whole article and its twin in the other edition. */
export async function getPassage(id: string, signal?: AbortSignal): Promise<PassageView> {
  const response = await fetch(`${API_BASE}/api/v1/passages/${encodeURIComponent(id)}`, {
    signal,
    headers: TUNNEL_HEADERS,
  })
  if (!response.ok) throw await apiError(response)
  return response.json()
}

/** Our copy of the gazette page (pdf_url is relative to the API). */
export function gazetteUrl(pdfUrl: string): string {
  return `${API_BASE}${pdfUrl}`
}

const localGazettes = new Map<string, Promise<boolean>>()

/**
 * Whether the back-end holds its own copy of the gazette. Without one it redirects to joradp.dz,
 * which refuses to be framed, so the page cannot be previewed in place. Asks for one byte, once
 * per file.
 */
export function hasLocalGazette(pdfUrl: string): Promise<boolean> {
  const url = gazetteUrl(pdfUrl.split('#')[0])
  let known = localGazettes.get(url)
  if (!known) {
    known = fetch(url, { redirect: 'manual', headers: { ...TUNNEL_HEADERS, Range: 'bytes=0-0' } })
      .then((response) => {
        void response.body?.cancel()
        return response.type !== 'opaqueredirect' && response.ok
      })
      .catch(() => false)
    localGazettes.set(url, known)
  }
  return known
}

/** A gazette URL opened at the passage's first page, whatever page the URL carried (FR-9). */
export function atPage(url: string, page: number): string {
  const hash = url.indexOf('#')
  return `${hash < 0 ? url : url.slice(0, hash)}#page=${page}`
}

export async function apiError(response: Response): Promise<ApiError> {
  let message = response.statusText
  try {
    const body = await response.json()
    message = typeof body.detail === 'string' ? body.detail : (body.error?.message ?? message)
  } catch {
    // not JSON: keep the status text
  }
  return new ApiError(response.status, message)
}

async function readEvents(
  body: ReadableStream<Uint8Array>,
  onStep: (step: TraceStep) => void,
): Promise<TaskResult> {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n')
    let end: number
    while ((end = buffer.indexOf('\n\n')) >= 0) {
      const block = buffer.slice(0, end)
      buffer = buffer.slice(end + 2)
      let event = 'message'
      const data: string[] = []
      for (const line of block.split('\n')) {
        if (line.startsWith('event:')) event = line.slice(6).trim()
        else if (line.startsWith('data:')) data.push(line.slice(5).replace(/^ /, ''))
      }
      if (!data.length) continue
      const payload = JSON.parse(data.join('\n'))
      if (event === 'step') onStep(payload)
      else if (event === 'done') return payload
      else if (event === 'error') throw new ApiError(500, payload.error?.message ?? 'error')
    }
  }
  throw new ApiError(500, 'The stream ended before the result.')
}
