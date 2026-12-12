// AnswerNode: compact pill representing a user's chosen fact or free-text answer on a branch.

import type { Node, NodeProps } from '@xyflow/react'
import { Check, PencilLine } from 'lucide-react'
import type { NodeOf } from '../../../lib/tree'
import { dimClass, type FlowNodeData } from './nodeHelpers'
import { NodeHandles } from './shared'

export type AnswerFlowNode = Node<FlowNodeData<NodeOf<'answer'>>, 'answer'>

export function AnswerNode({ data }: NodeProps<AnswerFlowNode>) {
  const { treeNode, language, isActive, isOnActivePath, isDimmed, callbacks } = data
  const dir = language === 'ar' ? 'rtl' : 'ltr'
  const isFreeText = treeNode.data.choiceId === null

  return (
    <div
      dir={dir}
      lang={language}
      onClick={() => callbacks.onSelectNode?.(treeNode.id)}
      className={`qanun-node-enter inline-flex max-w-[210px] min-w-[110px] items-center gap-1.5 rounded-full border px-3.5 py-2 text-small font-medium shadow-card transition-[border-color,background-color,opacity] duration-150 ${
        isActive
          ? 'qanun-node-active border-primary bg-primary-bg text-on-primary'
          : isOnActivePath
            ? 'border-primary-border bg-primary-tint text-primary'
            : 'border-border bg-bg-subtle text-fg hover:border-border-strong'
      } ${dimClass(isDimmed)}`}
    >
      <span className="shrink-0" aria-hidden>
        {isFreeText ? <PencilLine size={13} strokeWidth={2} /> : <Check size={13} strokeWidth={2.2} />}
      </span>
      <span className="truncate">
        <bdi>{treeNode.data.answer}</bdi>
      </span>
      <NodeHandles language={language} showTarget showSource />
    </div>
  )
}
