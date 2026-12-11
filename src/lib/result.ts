import type { TaskResult } from '../api/types'

/** The ready-to-show result of a check or draft task: its last step, kind `answer`. */
export function finalDetail<T>(result: TaskResult): T | null {
  const last = result.trace.steps.at(-1)
  return last?.kind === 'answer' ? (last.detail as T) : null
}
