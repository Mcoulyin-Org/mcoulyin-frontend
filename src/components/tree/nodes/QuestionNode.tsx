// QuestionNode: diamond-edged decision card showing a grounded fact-finding question.
// Clicking any earlier question reopens it in the panel so the user can add a sibling branch.

import type { Node, NodeProps } from '@xyflow/react'
import { AlertCircle, Diamond, GitBranch } from 'lucide-react'
import { COPY } from '../../../i18n'
import type { NodeOf } from '../../../lib/tree'
import { Spinner } from '../../ui'
import { dimClass, type FlowNodeData } from './nodeHelpers'
import { NodeCitationChips, NodeHandles } from './shared'

export type QuestionFlowNode = Node<FlowNodeData<NodeOf<'question'>>, 'question'>

export function QuestionNode({ data }: NodeProps<QuestionFlowNode>) {
  const { treeNode, language, isActive, isDimmed, branchCount = 0, callbacks } = data
  const t = COPY[language]
  const dir = language === 'ar' ? 'rtl' : 'ltr'
  const isPending = treeNode.status === 'pending' || treeNode.data === null
  const isError = treeNode.status === 'error'
  const q = treeNode.data

  return (
    <div
      dir={dir}
      lang={language}
      onClick={() => callbacks.onSelectNode?.(treeNode.id)}
      title={t.tree.reopenQuestion}
      className={`qanun-node-enter relative w-[272px] p-px transition-[opacity,transform] duration-150 ${
        isActive ? 'qanun-node-active' : ''
      } ${dimClass(isDimmed)}`}
    >
      {/* Outer chamfered border frame (diamond-edged card, shape before colour) */}
      <div
        className={`qanun-question-card p-[1.5px] transition-colors duration-150 ${
          isError
            ? 'bg-danger'
            : isActive
              ? 'bg-primary'
              : 'bg-border-strong hover:bg-primary-border'
        }`}
      >
        <div
          className={`qanun-question-card p-3.5 text-start ${
            isActive ? 'bg-primary-tint/40 bg-bg-elevated' : 'bg-bg-elevated'
          }`}
        >
          <div className="mb-1.5 flex items-center gap-1.5 text-caption font-semibold text-fg-muted">
            <Diamond
              size={13}
              strokeWidth={2}
              aria-hidden
              className={isActive ? 'fill-primary/20 text-primary' : 'text-primary'}
            />
            <span className={isActive ? 'text-primary' : 'text-fg-muted'}>{t.tree.question}</span>
            {branchCount > 1 && (
              <span className="ms-auto inline-flex items-center gap-1 rounded-full bg-bg-muted px-2 py-0.5 text-[11px] font-medium text-fg-muted">
                <GitBranch size={11} aria-hidden />
                {t.tree.branchCount(branchCount)}
              </span>
            )}
          </div>

          {isError ? (
            <div className="flex items-start gap-2 text-caption text-danger">
              <AlertCircle size={14} className="mt-0.5 shrink-0" aria-hidden />
              <span>{treeNode.error ?? t.tree.errorNode}</span>
            </div>
          ) : isPending || !q ? (
            <div className="space-y-2 py-1" aria-busy="true">
              <div className="flex items-center gap-2 text-caption text-fg-muted">
                <Spinner size={12} />
                <span>{t.tree.pendingQuestion}</span>
              </div>
              <div className="qanun-skeleton h-3.5 w-11/12 rounded-xs" />
              <div className="qanun-skeleton h-3 w-3/4 rounded-xs" />
            </div>
          ) : (
            <>
              <p className="text-small font-semibold text-fg">
                <bdi>{q.text}</bdi>
              </p>
              {q.why && (
                <p className="mt-1 line-clamp-2 text-caption text-fg-muted">
                  <bdi>{q.why}</bdi>
                </p>
              )}
              <NodeCitationChips
                citations={q.citations}
                passages={q.passages}
                language={language}
                activeSourceId={callbacks.activeSourceId}
                onOpenSource={callbacks.onOpenSource}
                sourceLabel={t.source}
              />
            </>
          )}
        </div>
      </div>

      <NodeHandles language={language} showTarget showSource />
    </div>
  )
}
