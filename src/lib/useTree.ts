// Feeds the scenario tree: holds it, runs the interview calls and the leaves' tasks, and fills
// pending nodes as replies arrive. The canvas and the question panel only read the tree and call
// these actions.

import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError, runTask } from '../api/client'
import { nextQuestion } from '../api/interview'
import type { Finding } from '../api/types'
import { finalDetail, orderFindings } from './result'
import * as T from './tree'

export interface TreeSession {
  tree: T.Tree | null
  /** The error behind each failed node, kept as an Error so it is described in the current language. */
  errors: Record<string, Error>
  /** Start a tree. A document root needs its file: it stays in memory, never in the tree. */
  start: (root: T.RootData, file?: File) => void
  /** Reopen a saved tree. A check's file is not kept, so its report can't be run again. */
  load: (tree: T.Tree) => void
  answer: (questionId: string, input: T.AnswerInput) => void
  answerNow: (questionId: string) => void
  retry: (nodeId: string) => void
  select: (nodeId: string) => void
  reset: () => void
}

function without(errors: Record<string, Error>, id: string): Record<string, Error> {
  if (!(id in errors)) return errors
  const rest = { ...errors }
  delete rest[id]
  return rest
}

export function useTreeSession(initial: T.Tree | null = null): TreeSession {
  const [tree, setTree] = useState<T.Tree | null>(initial)
  const [errors, setErrors] = useState<Record<string, Error>>({})
  // The tree as of the last change, for async steps that must build on the latest state.
  const current = useRef<T.Tree | null>(initial)
  const calls = useRef(new Map<string, AbortController>())
  const file = useRef<File | null>(null)

  const commit = useCallback((next: T.Tree | null) => {
    current.current = next
    setTree(next)
  }, [])

  const abortAll = useCallback(() => {
    for (const controller of calls.current.values()) controller.abort()
    calls.current.clear()
  }, [])

  useEffect(() => abortAll, [abortAll])

  /** Run `work` for node `id` with its own abort signal; a failure marks the node and keeps the error. */
  const track = useCallback(
    async (id: string, work: (signal: AbortSignal) => Promise<void>) => {
      const controller = new AbortController()
      calls.current.set(id, controller)
      setErrors((prev) => without(prev, id))
      try {
        await work(controller.signal)
      } catch (error) {
        if ((error as Error).name === 'AbortError' || !current.current?.nodes[id]) return
        commit(T.failNode(current.current, id, (error as Error).message))
        setErrors((prev) => ({ ...prev, [id]: error as Error }))
      } finally {
        calls.current.delete(id)
      }
    },
    [commit],
  )

  /** Run pending leaf `id`: its task with the path's facts and passages, steps streamed in. */
  const runLeaf = useCallback(
    (id: string) =>
      track(id, async (signal) => {
        const input = current.current && T.leafInput(current.current, id, file.current)
        // A reopened check has no file to run again.
        if (!input) throw new ApiError(400, 'no document to check')
        const result = await runTask(
          input,
          (step) => {
            if (current.current?.nodes[id]) commit(T.addLeafStep(current.current, id, step))
          },
          signal,
        )
        if (!current.current?.nodes[id]) return
        if (input.kind !== 'document') return commit(T.finishLeaf(current.current, id, result))
        const findings = finalDetail<{ findings: Finding[] }>(result)?.findings ?? []
        const done = T.finishLeaf(current.current, id, result)
        commit(T.addFindings(done, id, orderFindings(findings).filter((f) => f.status !== 'satisfied')))
      }),
    [commit, track],
  )

  /**
   * Fill pending question `id` from the interview. Several can run at once, one per branch. A
   * `ready` reply turns it into a leaf, which runs at once; a step that failed on the server's
   * side (`unavailable`, `error`) fails here too, so it can be retried.
   */
  const fetchQuestion = useCallback(
    (id: string) =>
      track(id, async (signal) => {
        const request = current.current && T.interviewRequest(current.current, id)
        if (!request) return
        const step = await nextQuestion(request, signal)
        if (step.type === 'ready' && (step.reason === 'unavailable' || step.reason === 'error'))
          throw new ApiError(503, `interview ${step.reason}`)
        if (!current.current?.nodes[id]) return
        const next = T.resolveQuestion(current.current, id, step)
        commit(next)
        if (next.nodes[id].kind === 'leaf') void runLeaf(id)
      }),
    [commit, runLeaf, track],
  )

  /** Add a pending leaf under `parentId`, make it active and run it. */
  const leafUnder = useCallback(
    (base: T.Tree, parentId: string) => {
      const { tree, id } = T.addLeaf(base, parentId, T.leafTaskFor(base, parentId))
      commit(tree)
      void runLeaf(id)
    },
    [commit, runLeaf],
  )

  /** Ask under `parentId`, or end the path in a leaf when it is as deep as it may go. */
  const askUnder = useCallback(
    (base: T.Tree, parentId: string) => {
      if (!T.canAsk(base, parentId)) return leafUnder(base, parentId)
      const { tree, id } = T.askNext(base, parentId)
      commit(tree)
      void fetchQuestion(id)
    },
    [commit, fetchQuestion, leafUnder],
  )

  const start = useCallback(
    (root: T.RootData, attached?: File) => {
      abortAll()
      setErrors({})
      file.current = attached ?? null
      const tree = T.createTree(root)
      // A check has no interview of its own: its report is the first leaf.
      if (root.task === 'document') leafUnder(tree, tree.rootId)
      else askUnder(tree, tree.rootId)
    },
    [abortAll, askUnder, leafUnder],
  )

  const load = useCallback(
    (saved: T.Tree) => {
      abortAll()
      setErrors({})
      file.current = null
      commit(saved)
    },
    [abortAll, commit],
  )

  const answer = useCallback(
    (questionId: string, input: T.AnswerInput) => {
      if (!current.current) return
      const { tree, id } = T.answer(current.current, questionId, input)
      // A branch already explored reopens where it went, at no cost.
      const [next] = T.children(tree, id)
      if (next) commit(T.setActive(tree, next.id))
      else askUnder(tree, id)
    },
    [askUnder, commit],
  )

  const answerNow = useCallback(
    (questionId: string) => {
      if (current.current) leafUnder(current.current, questionId)
    },
    [leafUnder],
  )

  const retry = useCallback(
    (nodeId: string) => {
      const node = current.current?.nodes[nodeId]
      if (!current.current || !node || node.status !== 'error') return
      if (node.kind !== 'question' && node.kind !== 'leaf') return
      commit(T.markPending(current.current, nodeId))
      void (node.kind === 'question' ? fetchQuestion(nodeId) : runLeaf(nodeId))
    },
    [commit, fetchQuestion, runLeaf],
  )

  const select = useCallback(
    (nodeId: string) => {
      if (current.current) commit(T.setActive(current.current, nodeId))
    },
    [commit],
  )

  const reset = useCallback(() => {
    abortAll()
    setErrors({})
    file.current = null
    commit(null)
  }, [abortAll, commit])

  return { tree, errors, start, load, answer, answerNow, retry, select, reset }
}
