// FindingNode: status-coded card for one document-check finding on a branch.
// Shape before colour: solid alert icon + tag for contradicted, dashed border for missing, check for satisfied.

import type { Node, NodeProps } from '@xyflow/react'
import { AlertCircle, AlertTriangle, CheckCircle2 } from 'lucide-react'
import { COPY } from '../../../i18n'
import type { NodeOf } from '../../../lib/tree'
import { FindingTag } from '../../ui'
import { dimClass, type FlowNodeData } from './nodeHelpers'
import { NodeCitationChips, NodeHandles } from './shared'

export type FindingFlowNode = Node<FlowNodeData<NodeOf<'finding'>>, 'finding'>

export function FindingNode({ data }: NodeProps<FindingFlowNode>) {
  const { treeNode, language, isActive, isDimmed, callbacks } = data
  const t = COPY[language]
  const dir = language === 'ar' ? 'rtl' : 'ltr'
  const { finding } = treeNode.data

  const statusMeta = {
    contradicted: {
      Icon: AlertCircle,
      border: 'border-danger/60',
      iconColor: 'text-danger',
    },
    missing: {
      Icon: AlertTriangle,
      border: 'border-dashed border-missing',
      iconColor: 'text-missing-fg',
    },
    satisfied: {
      Icon: CheckCircle2,
      border: 'border-primary-border',
      iconColor: 'text-primary',
    },
  }[finding.status]

  const StatusIcon = statusMeta.Icon

  return (
    <div
      dir={dir}
      lang={language}
      onClick={() => callbacks.onSelectNode?.(treeNode.id)}
      className={`qanun-node-enter w-[284px] rounded-xl border bg-bg-elevated p-3.5 text-start shadow-card transition-[border-color,box-shadow,opacity] duration-150 ${
        isActive ? 'qanun-node-active border-primary ring-2 ring-primary/25' : statusMeta.border
      } ${dimClass(isDimmed)}`}
    >
      <div className="mb-2 flex items-center gap-1.5">
        <StatusIcon size={15} strokeWidth={2} className={`shrink-0 ${statusMeta.iconColor}`} aria-hidden />
        <FindingTag status={finding.status} label={t.findings[finding.status]} />
        {finding.clause && (
          <span className="ms-auto truncate text-caption text-fg-muted">
            <bdi>{finding.clause.title}</bdi>
          </span>
        )}
      </div>

      <p className="line-clamp-3 text-small font-medium text-fg">
        <bdi>{finding.issue || finding.rule}</bdi>
      </p>

      {finding.fix && (
        <p className="mt-1 line-clamp-2 text-caption text-fg-muted">
          <bdi>{finding.fix}</bdi>
        </p>
      )}

      <NodeCitationChips
        citations={finding.citations}
        passages={finding.passages}
        language={language}
        activeSourceId={callbacks.activeSourceId}
        onOpenSource={callbacks.onOpenSource}
        sourceLabel={t.source}
      />

      {callbacks.renderFindingActions && (
        <div
          className="mt-2.5 border-t border-border pt-2"
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          {callbacks.renderFindingActions(treeNode)}
        </div>
      )}

      <NodeHandles language={language} showTarget showSource />
    </div>
  )
}
