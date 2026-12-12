// LeafNode: star-badged card holding a grounded answer, draft or document check result.
// Shows streaming steps while pending, citation chips when ready, and an optional actions slot.

import type { Node, NodeProps } from '@xyflow/react'
import { AlertCircle, Check, FileCheck2, FilePenLine, Star } from 'lucide-react'
import { COPY } from '../../../i18n'
import { markdownPreview } from '../../../lib/markdown'
import type { NodeOf } from '../../../lib/tree'
import { FindingTag, Spinner } from '../../ui'
import { dimClass, type FlowNodeData } from './nodeHelpers'
import { NodeCitationChips, NodeHandles } from './shared'

export type LeafFlowNode = Node<FlowNodeData<NodeOf<'leaf'>>, 'leaf'>

export function LeafNode({ data }: NodeProps<LeafFlowNode>) {
  const { treeNode, language, isActive, isDimmed, callbacks } = data
  const t = COPY[language]
  const dir = language === 'ar' ? 'rtl' : 'ltr'
  const { task, result, steps } = treeNode.data

  const kindLabel =
    task === 'brief'
      ? t.tree.draftResult
      : task === 'document'
        ? t.tree.checkResult
        : t.tree.result

  const KindIcon = task === 'brief' ? FilePenLine : task === 'document' ? FileCheck2 : Star

  const record = result?.record
  const isRefused = record?.refused === true

  return (
    <div
      dir={dir}
      lang={language}
      onClick={() => callbacks.onSelectNode?.(treeNode.id)}
      className={`qanun-node-enter w-[308px] rounded-2xl border bg-bg-elevated text-start shadow-card transition-[border-color,box-shadow,opacity] duration-150 ${
        treeNode.status === 'error'
          ? 'border-danger'
          : isActive
            ? 'qanun-node-active border-primary ring-2 ring-primary/25'
            : 'border-primary-border/80 hover:border-primary-border'
      } ${dimClass(isDimmed)}`}
    >
      {/* Star header bar (shape before colour: leaf = card with star) */}
      <div className="flex items-center gap-2 rounded-t-[15px] border-b border-border bg-primary-tint/55 px-3.5 py-2">
        <span className="inline-flex size-5 items-center justify-center rounded-full bg-primary-bg text-on-primary">
          <KindIcon size={12} strokeWidth={2.2} className="fill-current" aria-hidden />
        </span>
        <span className="text-caption font-semibold text-primary">{kindLabel}</span>
        {isRefused && (
          <span className="ms-auto">
            <FindingTag status="refused" label={t.tree.refusedLeaf} />
          </span>
        )}
      </div>

      <div className="p-3.5">
        {treeNode.status === 'pending' ? (
          <div className="space-y-2" aria-busy="true">
            <div className="flex items-center gap-2 text-caption font-medium text-fg-muted">
              <Spinner size={12} />
              <span>{t.tree.pendingLeaf}</span>
            </div>
            {steps.length > 0 ? (
              <ul className="space-y-1 pt-0.5 text-caption text-fg-muted">
                {steps.slice(-4).map((step, i) => {
                  const isLast = i === Math.min(steps.length, 4) - 1
                  return (
                    <li key={`${step.index}-${step.kind}`} className="flex items-center gap-1.5">
                      {isLast ? (
                        <Spinner size={10} />
                      ) : (
                        <Check size={11} className="shrink-0 text-primary" aria-hidden />
                      )}
                      <span className="truncate">{t.stepNames[step.kind] ?? step.title}</span>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <div className="space-y-1.5 pt-0.5">
                <div className="qanun-skeleton h-3.5 w-full rounded-xs" />
                <div className="qanun-skeleton h-3.5 w-5/6 rounded-xs" />
                <div className="qanun-skeleton h-3 w-2/3 rounded-xs" />
              </div>
            )}
          </div>
        ) : treeNode.status === 'error' ? (
          <div className="flex items-start gap-2 text-caption text-danger">
            <AlertCircle size={14} className="mt-0.5 shrink-0" aria-hidden />
            <span>{treeNode.error ?? t.tree.errorNode}</span>
          </div>
        ) : record ? (
          <>
            <p className="line-clamp-4 text-small text-fg">
              <bdi>{markdownPreview(record.answer)}</bdi>
            </p>
            <NodeCitationChips
              citations={record.citations}
              passages={record.passages}
              language={language}
              activeSourceId={callbacks.activeSourceId}
              onOpenSource={callbacks.onOpenSource}
              sourceLabel={t.source}
            />
          </>
        ) : null}

        {treeNode.status === 'ready' && callbacks.renderLeafActions && (
          <div
            className="mt-3 border-t border-border pt-2.5"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
          >
            {callbacks.renderLeafActions(treeNode)}
          </div>
        )}
      </div>

      <NodeHandles language={language} showTarget showSource />
    </div>
  )
}
