import type { Finding, TaskResult } from '../api/types'

/** Order findings as displayed (Design.md §8.7): non-compliant, missing, then satisfied. */
export function orderFindings(findings: Finding[]): Finding[] {
  return [
    ...findings.filter((f) => f.status === 'contradicted'),
    ...findings.filter((f) => f.status === 'missing'),
    ...findings.filter((f) => f.status === 'satisfied'),
  ]
}

/** The ready-to-show result of a check or draft task: its last step, kind `answer`. */
export function finalDetail<T>(result: TaskResult): T | null {
  const last = result.trace.steps.at(-1)
  return last?.kind === 'answer' ? (last.detail as T) : null
}

export interface Obligation {
  id: number
  text: string
  passages: string[]
  status: 'covered' | 'missing' | 'contradicted'
}

/**
 * What the draft had to cover, from its trace (agent/TRACES.md, "Drafting"): the checklist step
 * lists the requirements, the self-check flags the ones the first draft missed, and a revision that
 * did not fail fixes them. Empty when the trace has no checklist.
 */
export function draftObligations(result: TaskResult): Obligation[] {
  const steps = result.trace.steps
  const checklist = steps.find((s) => s.kind === 'plan' && Array.isArray(s.detail.requirements))
  const requirements = (checklist?.detail.requirements ?? []) as { id: number; text: string; passages: string[] }[]
  const selfCheck = steps.find((s) => s.kind === 'check')
  const findings = (selfCheck?.detail.findings ?? []) as { requirement: number; status: string }[]
  const revised = steps.some((s) => s.kind === 'draft' && 'problems' in s.detail && !s.detail.error)
  return requirements.map((r) => {
    const flagged = findings.find((f) => f.requirement === r.id && f.status !== 'satisfied')
    const status = !flagged || revised ? 'covered' : flagged.status === 'contradicted' ? 'contradicted' : 'missing'
    return { id: r.id, text: r.text, passages: r.passages ?? [], status }
  })
}
