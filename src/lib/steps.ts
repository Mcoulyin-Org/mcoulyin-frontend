// What the agent is doing now. The stream only reports finished steps, so the running one is
// inferred from the step order agent/TRACES.md gives for each kind of task.

import type { StepKind, TaskKind, TraceStep } from '../api/types'

export function runningStep(kind: TaskKind, steps: TraceStep[]): StepKind | null {
  const last = steps.at(-1)?.kind
  const searched = steps.some((s) => s.kind === 'search')
  if (kind === 'question') {
    // plan → search → answer → verify (again from search if a round finds nothing)
    return (
      ({ plan: 'search', search: 'answer', answer: 'verify' } as Partial<Record<StepKind, StepKind>>)[last ?? 'plan'] ??
      (last ? null : 'plan')
    )
  }
  if (kind === 'document') {
    // read → plan (classify) → search → plan (checklist) → check → verify → answer
    if (!last) return 'read'
    if (last === 'plan') return searched ? 'check' : 'search'
    return (
      ({ read: 'plan', search: 'plan', check: 'verify', verify: 'answer' } as Partial<Record<StepKind, StepKind>>)[
        last
      ] ?? null
    )
  }
  // brief: plan → search → plan (checklist) → draft → check → [draft] → verify → answer
  if (!last) return 'plan'
  if (last === 'plan') return searched ? 'draft' : 'search'
  return (
    ({ search: 'plan', draft: 'check', check: 'verify', verify: 'answer' } as Partial<Record<StepKind, StepKind>>)[
      last
    ] ?? null
  )
}

/** The short fact a finished step adds to its name in the panel: "3 passages", "5 clauses". */
export function stepFact(step: TraceStep): { count: number; unit: 'passages' | 'clauses' } | null {
  if (step.kind === 'search') return { count: step.passages.length, unit: 'passages' }
  if (step.kind === 'read' && Array.isArray(step.detail.clauses))
    return { count: step.detail.clauses.length, unit: 'clauses' }
  return null
}
