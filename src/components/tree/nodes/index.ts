import type { NodeTypes } from '@xyflow/react'
import { AnswerNode } from './AnswerNode'
import { FindingNode } from './FindingNode'
import { LeafNode } from './LeafNode'
import { QuestionNode } from './QuestionNode'
import { RootNode } from './RootNode'

export { AnswerNode, type AnswerFlowNode } from './AnswerNode'
export { FindingNode, type FindingFlowNode } from './FindingNode'
export { LeafNode, type LeafFlowNode } from './LeafNode'
export { QuestionNode, type QuestionFlowNode } from './QuestionNode'
export { RootNode, type RootFlowNode } from './RootNode'
export { type FlowNodeData, type TreeNodeCallbacks, buildSources } from './nodeHelpers'

/** Stable React Flow nodeTypes map (defined at module scope to avoid remounts). */
export const treeNodeTypes: NodeTypes = {
  root: RootNode,
  question: QuestionNode,
  answer: AnswerNode,
  leaf: LeafNode,
  finding: FindingNode,
}
