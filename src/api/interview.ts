// Shapes of POST /api/v1/interview/next (qanun-backend issues #130 and #131). The back-end is
// stateless: the UI sends the path from the interview root to the current node on every call, and
// gets back the next grounded question or `ready` with the facts that settle the answer.

import type { Citation, Finding } from './types'

export type InterviewRootKind = 'question' | 'brief' | 'finding'

export interface InterviewRoot {
  kind: InterviewRootKind
  text: string
  finding?: Finding // only for `finding` roots: the check report's finding, sent whole
}

/** One answered question, oldest first. `choice_id` is null for a free-text answer. */
export interface InterviewPathItem {
  question_id: string
  question: string
  answer: string
  choice_id: string | null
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

/** A fact the user established, sent to /tasks as `facts` once the interview is `ready`. */
export interface Fact {
  question: string
  answer: string
}

export type InterviewStep =
  | { type: 'question'; question: InterviewQuestion; passages: string[] }
  | { type: 'ready'; facts: Fact[]; passages: string[] }

/** The request limits the endpoint enforces (#131); the UI checks them before sending. */
export const INTERVIEW_LIMITS = {
  rootChars: 4_000,
  pathItems: 6,
  answerChars: 500,
  passages: 40,
} as const
