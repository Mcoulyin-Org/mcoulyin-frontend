// Finished tasks, kept in this browser only (S-FR-HistoryEmpty). A document is stored by its name:
// the file itself stays on the user's machine.

import type { TaskInput, TaskKind, TaskResult } from '../api/types'

const KEY = 'workbench.history.v1'
const MAX = 50

export interface HistoryEntry {
  id: string
  kind: TaskKind
  title: string // the question, the brief, or the document's name
  instruction?: string
  createdAt: string // ISO time
  result: TaskResult
}

export function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(KEY)
    const entries = raw ? JSON.parse(raw) : []
    return Array.isArray(entries) ? entries : []
  } catch {
    return []
  }
}

/** Saves a finished task first in the list; returns the new list. Storage errors keep the old one. */
export function addToHistory(input: TaskInput, result: TaskResult, entries: HistoryEntry[]): HistoryEntry[] {
  const entry: HistoryEntry = {
    id: `${Date.now()}-${result.record.id}`,
    kind: input.kind,
    title: input.kind === 'question' ? input.question : input.kind === 'brief' ? input.brief : input.file.name,
    instruction: input.kind === 'question' ? undefined : input.instruction,
    createdAt: new Date().toISOString(),
    result,
  }
  // Drop the oldest entries until the list fits in storage.
  for (let next = [entry, ...entries].slice(0, MAX); next.length; next = next.slice(0, -1)) {
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
      return next
    } catch {
      // quota exceeded: try with one fewer
    }
  }
  return entries
}

/** The input a stored task was run with. A document comes back as an empty file with its name. */
export function historyInput(entry: HistoryEntry): TaskInput {
  if (entry.kind === 'question') return { kind: 'question', question: entry.title }
  if (entry.kind === 'brief') return { kind: 'brief', brief: entry.title, instruction: entry.instruction }
  return { kind: 'document', file: new File([], entry.title), instruction: entry.instruction }
}
