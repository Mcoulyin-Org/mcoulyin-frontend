// Pure types and helpers shared by scenario tree node components.

import { Position } from '@xyflow/react'
import type { ReactNode } from 'react'
import type { Citation, Language, TaskResult } from '../../../api/types'
import type { CiteContext } from '../../CitedText'
import { passageFor, type Source } from '../../../lib/citations'
import type { NodeOf, TreeNode } from '../../../lib/tree'

export interface TreeNodeCallbacks {
  onSelectNode?: (nodeId: string) => void
  onOpenSource?: (source: Source) => void
  activeSourceId?: string | null
  renderLeafActions?: (node: NodeOf<'leaf'>) => ReactNode
  renderFindingActions?: (node: NodeOf<'finding'>) => ReactNode
}

export interface FlowNodeData<T extends TreeNode = TreeNode> extends Record<string, unknown> {
  treeNode: T
  language: Language
  isActive: boolean
  isOnActivePath: boolean
  isDimmed: boolean
  branchCount?: number
  callbacks: TreeNodeCallbacks
}

/** Target/source handle positions adapt to LR (French) and RL (Arabic). */
export function handlePositions(language: Language): { target: Position; source: Position } {
  return language === 'ar'
    ? { target: Position.Right, source: Position.Left }
    : { target: Position.Left, source: Position.Right }
}

/** Build Source objects from citation + passage metadata (never parses model text). */
export function buildSources(citations: Citation[], passages: string[]): Source[] {
  return citations.map((citation, idx) => ({
    n: idx + 1,
    citation,
    passageId: passageFor(citation, passages),
  }))
}

export function dimClass(isDimmed: boolean): string {
  return isDimmed ? 'opacity-45 hover:opacity-90 transition-opacity duration-200' : 'opacity-100'
}

/** What AnswerBody needs to turn a result's inline references into chips. */
export function resultCiteContext(
  result: TaskResult,
  label: string,
  activeSourceId?: string | null,
  onOpenSource?: (source: Source) => void,
): CiteContext {
  return {
    citations: result.record.citations,
    passages: result.record.passages,
    numbering: new Map(),
    activeId: activeSourceId ?? null,
    onOpen: (source) => onOpenSource?.(source),
    label,
    language: result.trace.language,
  }
}
