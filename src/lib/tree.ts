// The scenario tree: one model drives the canvas and the question panel; the canvas only renders
// it. The back-end is stateless, so the tree lives here and every interview call sends the path
// from its root. Every function is pure and returns a new tree, ready for React state.
//
// Shape: root → question → answer → question → … → leaf. A question can have several answers
// (one branch each); answering an already-answered question adds a sibling, never overwrites. A
// leaf holds a task's result; a check leaf's findings become `finding` nodes, and each can start
// an interview of its own.

import { INTERVIEW_LIMITS } from '../api/interview'
import type {
  Fact,
  InterviewPathItem,
  InterviewQuestion,
  InterviewRequest,
  InterviewRoot,
  InterviewStep,
  ReadyReason,
} from '../api/interview'
import type { Finding, TaskInput, TaskKind, TaskResult, TraceStep } from '../api/types'

export type NodeKind = 'root' | 'question' | 'answer' | 'leaf' | 'finding'
export type NodeStatus = 'pending' | 'ready' | 'error'

export interface RootData {
  task: TaskKind
  text: string // the question, the brief, or the document's name (the file stays on the user's machine)
  instruction?: string
}

/** The question the back-end returned; null while the call runs. */
export type QuestionData = InterviewQuestion | null

export interface AnswerData {
  questionId: string // the API's question id, not the node id
  answer: string // the choice's label or the user's own words
  choiceId: string | null // null for a free-text answer
}

export interface LeafData {
  task: TaskKind
  facts: Fact[]
  steps: TraceStep[] // streamed while the task runs
  result: TaskResult | null // record + trace, unchanged, so citations and panels work as-is
  reason?: ReadyReason // why the interview stopped, when it did (absent for "Answer now")
  // The brief, question or check instruction of a leaf an action made (LeafActions); absent, the
  // leaf runs the interview's own question or brief.
  prompt?: string
  // A draft's placeholders as the user filled them in, by token ("[DATE DE DÉBUT]" → "1er mars").
  // Typed by the user, shown and copied with the draft, never sent to the model.
  values?: Record<string, string>
}

export interface FindingData {
  finding: Finding
}

interface NodeBase {
  id: string
  parentId: string | null
  status: NodeStatus
  error?: string
}

export type TreeNode =
  | (NodeBase & { kind: 'root'; data: RootData })
  | (NodeBase & { kind: 'question'; data: QuestionData })
  | (NodeBase & { kind: 'answer'; data: AnswerData })
  | (NodeBase & { kind: 'leaf'; data: LeafData })
  | (NodeBase & { kind: 'finding'; data: FindingData })

export type NodeOf<K extends NodeKind> = Extract<TreeNode, { kind: K }>

export interface Tree {
  id: string
  rootId: string
  nodes: Record<string, TreeNode> // insertion order = sibling order
  activeId: string
  passages: string[] // the interview's passages, sent back so the server searches once per tree
}

/** The interview stops at this depth (the server enforces it too). */
export const MAX_DEPTH = INTERVIEW_LIMITS.pathItems

export type AnswerInput = { choiceId: string } | { text: string }

let counter = 0
function makeId(prefix: string): string {
  counter = (counter + 1) % 1_679_616
  return `${prefix}-${Date.now().toString(36)}${counter.toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

function put(tree: Tree, node: TreeNode, activate = false): Tree {
  return {
    ...tree,
    nodes: { ...tree.nodes, [node.id]: node },
    activeId: activate ? node.id : tree.activeId,
  }
}

function must(tree: Tree, id: string): TreeNode {
  const node = tree.nodes[id]
  if (!node) throw new Error(`tree: no node ${id}`)
  return node
}

function mustKind<K extends NodeKind>(tree: Tree, id: string, kind: K): NodeOf<K> {
  const node = must(tree, id)
  if (node.kind !== kind) throw new Error(`tree: node ${id} is a ${node.kind}, not a ${kind}`)
  return node as NodeOf<K>
}

function mergePassages(old: string[], added: string[]): string[] {
  return [...new Set([...old, ...added])].slice(0, INTERVIEW_LIMITS.passages)
}

// ── Reading ─────────────────────────────────────────────────────────────────────────────────────

export function createTree(root: RootData): Tree {
  const rootId = makeId('root')
  return {
    id: makeId('tree'),
    rootId,
    nodes: { [rootId]: { id: rootId, parentId: null, kind: 'root', status: 'ready', data: root } },
    activeId: rootId,
    passages: [],
  }
}

export function children(tree: Tree, id: string): TreeNode[] {
  return Object.values(tree.nodes).filter((n) => n.parentId === id)
}

/** The nodes from the tree's root down to `id`, both included. */
export function lineage(tree: Tree, id: string): TreeNode[] {
  const out: TreeNode[] = []
  for (let node: TreeNode | undefined = must(tree, id); node; ) {
    out.push(node)
    node = node.parentId ? tree.nodes[node.parentId] : undefined
  }
  return out.reverse()
}

/** The ids on the active path, to highlight it and dim the other branches. */
export function activePath(tree: Tree): Set<string> {
  return new Set(lineage(tree, tree.activeId).map((n) => n.id))
}

/** The nearest root or finding at or above `id`: where the interview that reaches `id` starts. */
function interviewStart(tree: Tree, id: string): NodeOf<'root'> | NodeOf<'finding'> {
  const nodes = lineage(tree, id)
  for (let i = nodes.length - 1; i >= 0; i--) {
    const node = nodes[i]
    if (node.kind === 'root' || node.kind === 'finding') return node
  }
  throw new Error('tree: no root') // unreachable: lineage always starts at the root
}

/** The answered questions from the interview's start down to `nodeId`, oldest first. */
export function pathTo(tree: Tree, nodeId: string): InterviewPathItem[] {
  const nodes = lineage(tree, nodeId)
  const start = nodes.indexOf(interviewStart(tree, nodeId))
  const path: InterviewPathItem[] = []
  for (const node of nodes.slice(start + 1)) {
    if (node.kind !== 'answer') continue
    const question = node.parentId ? tree.nodes[node.parentId] : undefined
    if (question?.kind !== 'question' || !question.data) continue
    path.push({
      question_id: node.data.questionId,
      question: question.data.text,
      answer: node.data.answer,
      choice_id: node.data.choiceId,
      choices: question.data.choices.map((c) => c.label),
    })
  }
  return path
}

export function factsTo(tree: Tree, nodeId: string): Fact[] {
  return pathTo(tree, nodeId).map((p) => ({ question: p.question, answer: p.answer }))
}

/** The task a leaf at `nodeId` runs: the root's own task, or a question under a finding. */
export function leafTaskFor(tree: Tree, nodeId: string): TaskKind {
  const start = interviewStart(tree, nodeId)
  return start.kind === 'root' ? start.data.task : 'question'
}

/** The situation `nodeId` belongs to: its interview's question or brief, or its finding's issue. */
export function situationOf(tree: Tree, nodeId: string): string {
  const start = interviewStart(tree, nodeId)
  return start.kind === 'finding' ? start.data.finding.issue || start.data.finding.rule : start.data.text
}

/** True when a question asked under `nodeId` would be within MAX_DEPTH. */
export function canAsk(tree: Tree, nodeId: string): boolean {
  return pathTo(tree, nodeId).length < MAX_DEPTH
}

/**
 * The body of POST /interview/next for a question asked under `nodeId` (or for the pending
 * question `nodeId` itself). Null when the interview starts at a document: a check has no
 * interview of its own.
 */
export function interviewRequest(tree: Tree, nodeId: string): InterviewRequest | null {
  const start = interviewStart(tree, nodeId)
  let root: InterviewRoot
  if (start.kind === 'finding') {
    const { finding } = start.data
    root = { kind: 'finding', text: finding.issue || finding.rule, finding }
  } else if (start.data.task === 'document') {
    return null
  } else {
    root = { kind: start.data.task, text: start.data.text.slice(0, INTERVIEW_LIMITS.rootChars) }
  }
  return { root, path: pathTo(tree, nodeId), passages: tree.passages }
}

/** Most facts a task takes (TaskRequest.facts in the back-end), each text at most 500 characters. */
const MAX_FACTS = 12
const MAX_FACT_CHARS = 500

/**
 * The task leaf `leafId` runs: its own prompt when an action made it, else the interview's own
 * question or brief; with the path's facts, and the passages its questions and findings cited
 * first, then the tree's, so the agent doesn't search again. A check needs its file; without one
 * (a reopened tree) there is no task to run.
 */
export function leafInput(tree: Tree, leafId: string, file?: File | null): TaskInput | null {
  const leaf = mustKind(tree, leafId, 'leaf')
  const { task, prompt } = leaf.data
  const start = interviewStart(tree, leafId)
  const own = start.kind === 'root' ? start.data : null
  const facts = leaf.data.facts
    .filter((f) => f.answer.trim())
    .slice(0, MAX_FACTS)
    .map((f) => ({ question: f.question.slice(0, MAX_FACT_CHARS), answer: f.answer.slice(0, MAX_FACT_CHARS) }))
  const cited = lineage(tree, leafId)
    .reverse()
    .flatMap((n) =>
      n.kind === 'question' && n.data ? n.data.passages : n.kind === 'finding' ? n.data.finding.passages : [],
    )
  const passages = mergePassages(cited, tree.passages)
  if (task === 'document') {
    if (!file) return null
    return { kind: 'document', file, instruction: prompt ?? own?.instruction, facts, passages }
  }
  if (task === 'brief') {
    const brief = prompt ?? (own?.task === 'brief' ? own.text : null)
    if (!brief) return null
    return { kind: 'brief', brief, instruction: prompt ? undefined : own?.instruction, facts, passages }
  }
  const question =
    prompt ?? (start.kind === 'finding' ? start.data.finding.issue || start.data.finding.rule : start.data.text)
  return { kind: 'question', question, facts, passages }
}

/** How many scenarios the tree holds: the ends of its branches (a check report counts once). */
export function scenarioCount(tree: Tree): number {
  const nodes = Object.values(tree.nodes)
  return nodes.filter(
    (n) => n.parentId && n.kind !== 'finding' && !nodes.some((c) => c.parentId === n.id && c.kind !== 'finding'),
  ).length
}

/** Ready leaves, in the order they were added, for Compare scenarios. */
export function leaves(tree: Tree): NodeOf<'leaf'>[] {
  return Object.values(tree.nodes).filter(
    (n): n is NodeOf<'leaf'> => n.kind === 'leaf' && n.status === 'ready',
  )
}

/**
 * The tree as it can be saved: questions still loading and leaves that never finished are left
 * out (the calls behind them die with the page). Answering the same way again asks once more. An
 * active node that was left out passes the focus to its nearest kept ancestor.
 */
export function savable(tree: Tree): Tree {
  const drop = (n: TreeNode) =>
    (n.kind === 'question' && n.status === 'pending') || (n.kind === 'leaf' && n.status !== 'ready')
  const nodes: Record<string, TreeNode> = {}
  for (const node of Object.values(tree.nodes)) {
    // Parents come before their children, so a dropped parent is already missing here.
    if (drop(node) || (node.parentId && !nodes[node.parentId])) continue
    nodes[node.id] = node
  }
  let activeId: string | null = tree.activeId
  while (activeId && !nodes[activeId]) activeId = tree.nodes[activeId]?.parentId ?? null
  return { ...tree, nodes, activeId: activeId ?? tree.rootId }
}

// ── Changing ────────────────────────────────────────────────────────────────────────────────────

export function setActive(tree: Tree, id: string): Tree {
  must(tree, id)
  return { ...tree, activeId: id }
}

/** Add a pending question under `parentId` (a root, an answer or a finding) and make it active. */
export function askNext(tree: Tree, parentId: string): { tree: Tree; id: string } {
  const parent = must(tree, parentId)
  if (parent.kind === 'question' || parent.kind === 'leaf')
    throw new Error(`tree: a question can't follow a ${parent.kind}`)
  const id = makeId('q')
  return { tree: put(tree, { id, parentId, kind: 'question', status: 'pending', data: null }, true), id }
}

/**
 * Fill a pending question with the interview's reply. A `ready` reply turns the node into a
 * pending leaf with the facts, for the task the interview's start calls for.
 */
export function resolveQuestion(tree: Tree, id: string, step: InterviewStep): Tree {
  const node = mustKind(tree, id, 'question')
  const next = { ...tree, passages: mergePassages(tree.passages, step.passages) }
  if (step.type === 'question') return put(next, { ...node, status: 'ready', error: undefined, data: step.question })
  return put(next, {
    id,
    parentId: node.parentId,
    kind: 'leaf',
    status: 'pending',
    data: { task: leafTaskFor(tree, id), facts: step.facts ?? [], steps: [], result: null, reason: step.reason },
  })
}

/** Mark a pending question or leaf as failed; the message is shown on the node. */
export function failNode(tree: Tree, id: string, message: string): Tree {
  return put(tree, { ...must(tree, id), status: 'error', error: message })
}

/** Put a failed node back to pending, and make it active, before retrying its call. */
export function markPending(tree: Tree, id: string): Tree {
  return put(tree, { ...must(tree, id), status: 'pending', error: undefined }, true)
}

/**
 * Answer a ready question. A question that already has answers gets a sibling branch; giving the
 * same answer again reopens its branch instead of adding a copy (and its questions, already paid).
 */
export function answer(tree: Tree, questionId: string, input: AnswerInput): { tree: Tree; id: string } {
  const question = mustKind(tree, questionId, 'question')
  if (question.status !== 'ready' || !question.data) throw new Error(`tree: question ${questionId} isn't ready`)
  let data: AnswerData
  if ('choiceId' in input) {
    const choice = question.data.choices.find((c) => c.id === input.choiceId)
    if (!choice) throw new Error(`tree: no choice ${input.choiceId} on ${questionId}`)
    data = { questionId: question.data.id, answer: choice.label, choiceId: choice.id }
  } else {
    const text = input.text.trim().slice(0, INTERVIEW_LIMITS.answerChars)
    if (!text) throw new Error('tree: empty answer')
    data = { questionId: question.data.id, answer: text, choiceId: null }
  }
  const same = children(tree, questionId).find(
    (n) =>
      n.kind === 'answer' &&
      (data.choiceId ? n.data.choiceId === data.choiceId : !n.data.choiceId && n.data.answer === data.answer),
  )
  if (same) return { tree: setActive(tree, same.id), id: same.id }
  const id = makeId('a')
  return { tree: put(tree, { id, parentId: questionId, kind: 'answer', status: 'ready', data }, true), id }
}

/**
 * Add a pending leaf under `parentId` and make it active: "Answer now" on a question, a check root,
 * or an action on a leaf or finding. Its facts are the answers on the way down unless given.
 */
export function addLeaf(
  tree: Tree,
  parentId: string,
  task: TaskKind,
  { facts = factsTo(tree, parentId), prompt }: { facts?: Fact[]; prompt?: string } = {},
): { tree: Tree; id: string } {
  must(tree, parentId)
  const id = makeId('leaf')
  const data: LeafData = { task, facts, steps: [], result: null, ...(prompt ? { prompt } : {}) }
  return { tree: put(tree, { id, parentId, kind: 'leaf', status: 'pending', data }, true), id }
}

export function addLeafStep(tree: Tree, id: string, step: TraceStep): Tree {
  const leaf = mustKind(tree, id, 'leaf')
  return put(tree, { ...leaf, data: { ...leaf.data, steps: [...leaf.data.steps, step] } })
}

export function finishLeaf(tree: Tree, id: string, result: TaskResult): Tree {
  const leaf = mustKind(tree, id, 'leaf')
  return put(tree, {
    ...leaf,
    status: 'ready',
    error: undefined,
    data: { ...leaf.data, steps: result.trace.steps, result },
  })
}

/** Keep the values the user typed for a draft leaf's placeholders. */
export function setLeafValues(tree: Tree, id: string, values: Record<string, string>): Tree {
  const leaf = mustKind(tree, id, 'leaf')
  return put(tree, { ...leaf, data: { ...leaf.data, values } })
}

/** A draft with each filled placeholder replaced by its value; empty ones stay as tokens. */
export function fillPlaceholders(text: string, values: Record<string, string> = {}): string {
  return Object.entries(values).reduce((out, [token, value]) => (value.trim() ? out.split(token).join(value.trim()) : out), text)
}

/** A check leaf's findings become nodes under it, in the order given. */
export function addFindings(tree: Tree, leafId: string, findings: Finding[]): Tree {
  mustKind(tree, leafId, 'leaf')
  return findings.reduce<Tree>(
    (t, finding) =>
      put(t, { id: makeId('f'), parentId: leafId, kind: 'finding', status: 'ready', data: { finding } }),
    tree,
  )
}
