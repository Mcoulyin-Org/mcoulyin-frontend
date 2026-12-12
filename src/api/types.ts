// Shapes of the back-end API. AnswerRecord, Trace and TraceStep mirror the frozen models in
// qanun-backend src/workbench/legal/models.py; step `detail` keys follow agent/TRACES.md.

export type Language = 'fr' | 'ar'
export type TaskKind = 'question' | 'document' | 'brief'
export type StepKind = 'plan' | 'search' | 'read' | 'check' | 'draft' | 'verify' | 'answer' | 'error'
export type Outcome = 'answered' | 'refused' | 'fallback' | 'error'

export interface Citation {
  text: string // "Décret exécutif n° 19-379", in the task's language
  article: string // "5", "1", "12 bis"
}

export interface AnswerRecord {
  id: string
  answer: string
  refused: boolean
  citations: Citation[]
  passages: string[] // passage IDs, in order of use
}

export interface TraceStep {
  index: number
  kind: StepKind
  title: string // developer English; user-facing text lives in detail and the record
  detail: Record<string, unknown>
  passages: string[]
  llm_calls: number
  duration_ms: number
}

export interface Trace {
  task_id: string
  task_kind: TaskKind
  language: Language
  model: string
  steps: TraceStep[]
  outcome: Outcome
  llm_calls: number
  prompt_tokens: number
  completion_tokens: number
  duration_ms: number
}

export interface TaskResult {
  record: AnswerRecord
  trace: Trace
}

// The check agent's last step: answer.detail.findings
export type FindingStatus = 'contradicted' | 'missing' | 'satisfied'

export interface Finding {
  requirement: number
  status: FindingStatus
  rule: string
  issue: string
  fix: string
  clause: { id: string; title: string; page: number | null } | null
  quote: string
  citations: Citation[]
  passages: string[]
}

// The drafting agent's last step: answer.detail
export interface DraftResult {
  document: string // Markdown
  notes: string[]
  missing: string[]
  placeholders: string[]
  citations: Citation[]
  doc_type: string
}

// GET /api/v1/passages/{id}: a Passage without embed_text, plus pdf_url
export interface Passage {
  passage_id: string
  text: string
  language: Language
  edition: 'F' | 'A'
  issue_year: number
  issue_number: number
  issue_date: string
  text_type: string
  text_number: string | null
  text_date: string | null
  text_key: string
  text_title: string
  citation_text: string
  article: string | null
  article_label: string
  part: number
  part_count: number
  section_path: string[]
  page_start: number
  page_end: number
  pdf_file: string
  source_url: string
  twin_id: string | null
  pdf_url: string
}

export interface PassageView {
  passage: Passage
  article: Passage[]
  twin: Passage | null
}

/** One earlier message of the same chat, sent so a follow-up is read in context. */
export interface HistoryMessage {
  role: 'user' | 'assistant'
  content: string
}

/** An answer the user gave along a scenario tree path, sent to a leaf's task as `facts`. */
export interface Fact {
  question: string
  answer: string
}

/**
 * What a scenario tree leaf adds to its task: the path's facts (at most 12) and the passages its
 * questions relied on (at most 40), pinned so the agent doesn't search again.
 */
export interface LeafContext {
  facts?: Fact[]
  passages?: string[]
}

export type TaskInput =
  | ({ kind: 'question'; question: string } & LeafContext)
  | ({ kind: 'brief'; brief: string; instruction?: string } & LeafContext)
  | ({ kind: 'document'; file: File; instruction?: string } & LeafContext)

export const PASSAGE_ID_RE =
  /^[fa]\d{7}\.[a-z]+-[0-9a-z-]+(?:~\d+)?\.(?:art\d+[a-z]*|pre|annex\d+|body)\.\d+$/
