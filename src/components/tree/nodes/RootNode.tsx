// RootNode: anchors the scenario tree with the initial legal situation, brief or document check.

import type { Node, NodeProps } from '@xyflow/react'
import { FileCheck2, FilePenLine, Scale } from 'lucide-react'
import { COPY } from '../../../i18n'
import type { NodeOf } from '../../../lib/tree'
import { dimClass, type FlowNodeData } from './nodeHelpers'
import { NodeHandles } from './shared'

export type RootFlowNode = Node<FlowNodeData<NodeOf<'root'>>, 'root'>

export function RootNode({ data }: NodeProps<RootFlowNode>) {
  const { treeNode, language, isActive, isDimmed, callbacks } = data
  const t = COPY[language]
  const dir = language === 'ar' ? 'rtl' : 'ltr'

  const Icon =
    treeNode.data.task === 'brief'
      ? FilePenLine
      : treeNode.data.task === 'document'
        ? FileCheck2
        : Scale

  return (
    <div
      dir={dir}
      lang={language}
      onClick={() => callbacks.onSelectNode?.(treeNode.id)}
      className={`qanun-node-enter w-[260px] rounded-xl border bg-bg-elevated p-3.5 text-start shadow-card transition-[border-color,box-shadow,opacity] duration-150 ${
        isActive
          ? 'qanun-node-active border-primary-border ring-2 ring-primary/25'
          : 'border-border-strong hover:border-primary-border/70'
      } ${dimClass(isDimmed)}`}
    >
      <div className="mb-1.5 flex items-center gap-1.5 text-caption font-semibold text-primary">
        <span className="inline-flex size-5 items-center justify-center rounded-md bg-primary-tint text-primary">
          <Icon size={13} strokeWidth={2} aria-hidden />
        </span>
        <span>{t.tree.situation}</span>
      </div>
      <p className="line-clamp-4 text-small font-medium text-fg">
        <bdi>{treeNode.data.text}</bdi>
      </p>
      {treeNode.data.instruction && (
        <p className="mt-1 line-clamp-2 text-caption text-fg-muted">
          <bdi>{treeNode.data.instruction}</bdi>
        </p>
      )}
      <NodeHandles language={language} showTarget={false} showSource />
    </div>
  )
}
