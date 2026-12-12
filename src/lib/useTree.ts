// Feeds the scenario tree: holds it, runs the interview calls and fills pending nodes as replies
// arrive. The canvas and the question panel only read the tree and call these actions.

import { useCallback, useEffect, useRef, useState } from 'react'
import { nextQuestion } from '../api/interview'
import * as T from './tree'

export interface TreeSession {
  tree: T.Tree | null
  /** The error behind each failed node, kept as an Error so it is described in the current language. */
  errors: Record<string, Error>
  start: (root: T.RootData) => void
  answer: (questionId: string, input: T.AnswerInput) => void
  answerNow: (questionId: string) => void
  retry: (nodeId: string) => void
  select: (nodeId: string) => void
  reset: () => void
}

export function useTreeSession(initial: T.Tree | null = null): TreeSession {
  const [tree, setTree] = useState<T.Tree | null>(initial)
  const [errors, setErrors] = useState<Record<string, Error>>({})
  // The tree as of the last change, for async steps that must build on the latest state.
  const current = useRef<T.Tree | null>(initial)
  const calls = useRef(new Map<string, AbortController>())

  const commit = useCallback((next: T.Tree | null) => {
    current.current = next
    setTree(next)
  }, [])

  const abortAll = useCallback(() => {
    for (const controller of calls.current.values()) controller.abort()
    calls.current.clear()
  }, [])

  useEffect(() => abortAll, [abortAll])

  /** Fill pending question `id` from the interview. Several can run at once, one per branch. */
  const fetchQuestion = useCallback(
    async (id: string) => {
      const tree = current.current
      const request = tree && T.interviewRequest(tree, id)
      if (!request) return
      const controller = new AbortController()
      calls.current.set(id, controller)
      setErrors((prev) => {
        if (!(id in prev)) return prev
        const rest = { ...prev }
        delete rest[id]
        return rest
      })
      try {
        const step = await nextQuestion(request, controller.signal)
        if (current.current?.nodes[id]) commit(T.resolveQuestion(current.current, id, step))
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

  /** Ask under `parentId`, or end the path in a leaf when it is as deep as it may go. */
  const askUnder = useCallback(
    (base: T.Tree, parentId: string) => {
      if (!T.canAsk(base, parentId)) {
        commit(T.addLeaf(base, parentId, T.leafTaskFor(base, parentId)).tree)
        return
      }
      const { tree, id } = T.askNext(base, parentId)
      commit(tree)
      void fetchQuestion(id)
    },
    [commit, fetchQuestion],
  )

  const start = useCallback(
    (root: T.RootData) => {
      abortAll()
      setErrors({})
      const tree = T.createTree(root)
      if (root.task === 'document') commit(T.addLeaf(tree, tree.rootId, 'document').tree)
      else askUnder(tree, tree.rootId)
    },
    [abortAll, askUnder, commit],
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
      if (!current.current) return
      commit(T.addLeaf(current.current, questionId, T.leafTaskFor(current.current, questionId)).tree)
    },
    [commit],
  )

  const retry = useCallback(
    (nodeId: string) => {
      const node = current.current?.nodes[nodeId]
      if (!current.current || node?.kind !== 'question' || node.status !== 'error') return
      commit(T.markPending(current.current, nodeId))
      void fetchQuestion(nodeId)
    },
    [commit, fetchQuestion],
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
    commit(null)
  }, [abortAll, commit])

  return { tree, errors, start, answer, answerNow, retry, select, reset }
}
