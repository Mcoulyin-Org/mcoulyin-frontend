// Multi-turn conversations, kept in this browser only (localStorage). A document is stored by its
// name: the file itself stays on the user's machine.

import type { HistoryMessage, TaskInput, TaskKind, TaskResult } from '../api/types'
import { savable, type Tree } from './tree'

const KEY = 'workbench.conversations.v2'
const LEGACY_KEY = 'workbench.history.v1'
const MAX = 50
// What the API accepts for `history` (TaskRequest in the back-end): 12 messages of 4 000 chars.
const HISTORY_MESSAGES = 12
const HISTORY_CHARS = 4_000

export interface SavedTurn {
  id: string
  kind: TaskKind
  prompt: string // the question, the brief, or the document's name
  instruction?: string
  result: TaskResult
}

export interface Conversation {
  id: string
  kind: TaskKind
  title: string
  createdAt: string // ISO time
  updatedAt: string // ISO time
  turns: SavedTurn[] // empty for a scenario tree
  tree?: Tree // a scenario tree, saved whole (its id is the entry's id)
}

export type DateGroup = 'today' | 'yesterday' | 'week' | 'older'

interface LegacyEntry {
  id: string
  kind: TaskKind
  title: string
  instruction?: string
  createdAt: string
  result: TaskResult
}

function makeChatId(): string {
  return `chat-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function promptOf(input: TaskInput): string {
  return input.kind === 'question' ? input.question : input.kind === 'brief' ? input.brief : input.file.name
}

function persist(list: Conversation[]): Conversation[] {
  const capped = list.slice(0, MAX)
  for (let next = capped; next.length >= 0; next = next.slice(0, -1)) {
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
      return next
    } catch {
      if (next.length === 0) break
    }
  }
  return list
}

export function loadConversations(): Conversation[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return parsed
    }
    const legacyRaw = localStorage.getItem(LEGACY_KEY)
    if (!legacyRaw) return []
    const legacy = JSON.parse(legacyRaw) as LegacyEntry[]
    if (!Array.isArray(legacy)) return []
    const migrated: Conversation[] = legacy.map((e) => ({
      id: e.id,
      kind: e.kind,
      title: e.title,
      createdAt: e.createdAt,
      updatedAt: e.createdAt,
      turns: [
        {
          id: `${e.id}-0`,
          kind: e.kind,
          prompt: e.title,
          instruction: e.instruction,
          result: e.result,
        },
      ],
    }))
    return persist(migrated)
  } catch {
    return []
  }
}

/** Appends (or replaces on retry) a finished turn in the active conversation and moves it to the top. */
export function saveTurn(
  chatId: string | null,
  turnId: string,
  input: TaskInput,
  result: TaskResult,
  conversations: Conversation[],
): { chatId: string; conversations: Conversation[] } {
  const now = new Date().toISOString()
  const turn: SavedTurn = {
    id: turnId,
    kind: input.kind,
    prompt: promptOf(input),
    instruction: input.kind === 'question' ? undefined : input.instruction,
    result,
  }
  const existing = chatId ? conversations.find((c) => c.id === chatId) : undefined
  let updated: Conversation
  let rest: Conversation[]
  if (existing) {
    const idx = existing.turns.findIndex((t) => t.id === turnId)
    const turns =
      idx >= 0 ? existing.turns.map((t, i) => (i === idx ? turn : t)) : [...existing.turns, turn]
    updated = { ...existing, updatedAt: now, turns }
    rest = conversations.filter((c) => c.id !== existing.id)
  } else {
    const id = chatId ?? makeChatId()
    updated = {
      id,
      kind: input.kind,
      title: turn.prompt,
      createdAt: now,
      updatedAt: now,
      turns: [turn],
    }
    rest = conversations
  }
  const saved = persist([updated, ...rest])
  return { chatId: updated.id, conversations: saved }
}

/**
 * Save a scenario tree as its history entry and move it to the top. Nothing is saved until the
 * tree holds more than its root, as a chat is saved only once a turn has finished.
 */
export function saveTree(tree: Tree, conversations: Conversation[]): Conversation[] {
  const saved = savable(tree)
  const root = saved.nodes[saved.rootId]
  if (root.kind !== 'root' || Object.keys(saved.nodes).length < 2) return conversations
  const now = new Date().toISOString()
  const existing = conversations.find((c) => c.id === tree.id)
  const entry: Conversation = {
    id: tree.id,
    kind: root.data.task,
    title: existing?.title ?? root.data.text,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    turns: [],
    tree: saved,
  }
  return persist([entry, ...conversations.filter((c) => c.id !== tree.id)])
}

export function renameConversation(
  chatId: string,
  title: string,
  conversations: Conversation[],
): Conversation[] {
  const clean = title.trim()
  if (!clean) return conversations
  const next = conversations.map((c) => (c.id === chatId ? { ...c, title: clean } : c))
  return persist(next)
}

export function deleteConversation(chatId: string, conversations: Conversation[]): Conversation[] {
  const next = conversations.filter((c) => c.id !== chatId)
  return persist(next)
}

/** The input a stored turn was run with. A document comes back as an empty file with its name. */
export function turnInput(turn: SavedTurn): TaskInput {
  if (turn.kind === 'question') return { kind: 'question', question: turn.prompt }
  if (turn.kind === 'brief') return { kind: 'brief', brief: turn.prompt, instruction: turn.instruction }
  return { kind: 'document', file: new File([], turn.prompt), instruction: turn.instruction }
}

export function dateGroup(iso: string, now = new Date()): DateGroup {
  const d = new Date(iso)
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const startOfItem = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const days = Math.floor((startOfToday - startOfItem) / 86_400_000)
  if (days <= 0) return 'today'
  if (days === 1) return 'yesterday'
  if (days < 7) return 'week'
  return 'older'
}

export function groupConversations(conversations: Conversation[]): { group: DateGroup; items: Conversation[] }[] {
  const order: DateGroup[] = ['today', 'yesterday', 'week', 'older']
  const buckets = new Map<DateGroup, Conversation[]>()
  const now = new Date()
  for (const conv of conversations) {
    const g = dateGroup(conv.updatedAt, now)
    const list = buckets.get(g)
    if (list) list.push(conv)
    else buckets.set(g, [conv])
  }
  return order.filter((g) => buckets.has(g)).map((g) => ({ group: g, items: buckets.get(g)! }))
}

function clip(text: string): string {
  const clean = text.trim()
  return clean.length > HISTORY_CHARS ? `${clean.slice(0, HISTORY_CHARS - 1).trimEnd()}…` : clean
}

function userMessage(input: TaskInput): string {
  if (input.kind === 'question') return input.question
  if (input.kind === 'brief') return input.brief // the drafting agent merges earlier briefs
  return input.instruction ? `[${input.file.name}] ${input.instruction}` : `[${input.file.name}]`
}

/**
 * The finished turns of a chat as the API's `history`: user then assistant, oldest first, the most
 * recent ones only. Turns still running or that failed carry no answer, so they are left out.
 */
export function chatHistory(turns: { input: TaskInput; result: TaskResult | null }[]): HistoryMessage[] {
  const messages: HistoryMessage[] = []
  for (const { input, result } of turns) {
    if (!result) continue
    const user = clip(userMessage(input))
    const assistant = clip(result.record.answer)
    if (!user || !assistant) continue
    messages.push({ role: 'user', content: user }, { role: 'assistant', content: assistant })
  }
  return messages.slice(-HISTORY_MESSAGES)
}
