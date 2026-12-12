// Shapes of POST /api/v1/interview/next (qanun-backend issues #130 and #131). The back-end is
// stateless: the UI sends the path from the interview root to the current node on every call, and
// gets back the next grounded question or `ready` with the facts that settle the answer.

import { API_BASE, API_KEY, INTERVIEW_MOCK } from '../config'
import { apiError, TUNNEL_HEADERS } from './client'
import type { Citation, Fact, Finding } from './types'

export type { Fact }

export type InterviewRootKind = 'question' | 'brief' | 'finding'

export interface InterviewRoot {
  kind: InterviewRootKind
  text: string
  finding?: Finding // only for `finding` roots: the check report's finding, sent whole
}

/** One answered question, oldest first. `choice_id` is null for a free-text answer. `choices`
 * are the labels the question offered: they tell the server what a picked answer rules out
 * ("Autre" means none of the others). */
export interface InterviewPathItem {
  question_id: string
  question: string
  answer: string
  choice_id: string | null
  choices: string[]
}

export interface InterviewRequest {
  root: InterviewRoot
  path: InterviewPathItem[]
  passages: string[] // returned by the previous call, so the server doesn't search again
}

export interface InterviewChoice {
  id: string
  label: string
}

export interface InterviewQuestion {
  id: string
  text: string
  choices: InterviewChoice[]
  free_text: boolean
  why: string // grounded: its citations come from passage metadata
  citations: Citation[]
  passages: string[]
}

export type InterviewStep =
  | { type: 'question'; question: InterviewQuestion; passages: string[] }
  | { type: 'ready'; facts: Fact[]; passages: string[]; reason?: ReadyReason }

/**
 * Why the interview is `ready`. Only `settled` and `depth` are grounded results; `ungrounded` and
 * `no_passages` mean no further question could be tied to an article; `unavailable` and `error`
 * mean the step failed.
 */
export type ReadyReason = 'settled' | 'depth' | 'ungrounded' | 'no_passages' | 'unavailable' | 'error'

/** The request limits the endpoint enforces (#131); the UI checks them before sending. */
export const INTERVIEW_LIMITS = {
  rootChars: 4_000,
  pathItems: 6,
  answerChars: 500,
  passages: 40,
} as const

/** The next grounded question for a path, or `ready`. One LLM call; no stream. */
export async function nextQuestion(request: InterviewRequest, signal?: AbortSignal): Promise<InterviewStep> {
  if (INTERVIEW_MOCK) return mockNext(request, signal)
  const headers: Record<string, string> = {
    ...TUNNEL_HEADERS,
    'Content-Type': 'application/json',
    Accept: 'application/json',
  }
  if (API_KEY) headers.Authorization = `Bearer ${API_KEY}`
  const response = await fetch(`${API_BASE}/api/v1/interview/next`, {
    method: 'POST',
    headers,
    body: JSON.stringify(request),
    signal,
  })
  if (!response.ok) throw await apiError(response)
  return response.json()
}

/** The demo script, loaded only when the mock is on, after a short wait so pending states show. */
async function mockNext(request: InterviewRequest, signal?: AbortSignal): Promise<InterviewStep> {
  const { demoInterviewNext } = await import('../fixtures/tree-demo')
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, 700)
    signal?.addEventListener('abort', () => {
      clearTimeout(timer)
      reject(new DOMException('Aborted', 'AbortError'))
    })
  })
  return demoInterviewNext(request)
}
