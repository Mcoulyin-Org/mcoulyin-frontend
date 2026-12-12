// Accessible vertical list view of the active scenario path (phone default + desktop toggle).
// Each question with multiple answers renders its branches as tabs so users can switch paths cleanly.

import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  Columns2,
  Diamond,
  FileCheck2,
  FilePenLine,
  Network,
  Scale,
  Star,
} from 'lucide-react'
import { type KeyboardEvent, type ReactNode, useMemo } from 'react'
import type { Language } from '../../api/types'
import { COPY } from '../../i18n'
import type { Source } from '../../lib/citations'
import { activePath, children, leaves, type NodeOf, type Tree, type TreeNode } from '../../lib/tree'
import { FindingTag, Spinner } from '../ui'
import { AnswerBody } from '../Results'
import { resultCiteContext } from './nodes/nodeHelpers'
import { NodeCitationChips } from './nodes/shared'

export interface TreeListProps {
  tree: Tree
  language: Language
  activeSourceId?: string | null
  onSelectNode?: (nodeId: string) => void
  onOpenSource?: (source: Source) => void
  onToggleCanvasView?: () => void
  onOpenCompare?: () => void
  renderLeafActions?: (node: NodeOf<'leaf'>) => ReactNode
  renderFindingActions?: (node: NodeOf<'finding'>) => ReactNode
  className?: string
}

/** Enter or Space on a card that acts as a button, like a native button. */
function onKeyActivate(e: KeyboardEvent, act: () => void) {
  if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return
  e.preventDefault()
  act()
}

/**
 * Walk from root down the active branch: follow ancestors of `activeId`, then descend into the
 * first child below `activeId` so switching a branch tab immediately displays that branch's path.
 */
function activeBranchNodes(tree: Tree): TreeNode[] {
  const onPath = activePath(tree)
  const path: TreeNode[] = []
  const visited = new Set<string>()
  let cursor: TreeNode | undefined = tree.nodes[tree.rootId]

  while (cursor && !visited.has(cursor.id)) {
    visited.add(cursor.id)
    path.push(cursor)
    const kids = children(tree, cursor.id)
    if (!kids.length) break
    const nextOnActive = kids.find((k) => onPath.has(k.id))
    if (nextOnActive) {
      cursor = nextOnActive
    } else if (kids.every((k) => k.kind === 'finding')) {
      break
    } else {
      cursor = kids[0]
    }
  }
  return path
}

/** Find the deepest descendant along the first path from `startId` so tab clicks jump into the branch. */
function branchTip(tree: Tree, startId: string): string {
  let cursorId = startId
  const visited = new Set<string>()
  while (!visited.has(cursorId)) {
    visited.add(cursorId)
    const kids = children(tree, cursorId)
    if (!kids.length || kids.every((k) => k.kind === 'finding')) break
    cursorId = kids[0].id
  }
  return cursorId
}

export function TreeList({
  tree,
  language,
  activeSourceId,
  onSelectNode,
  onOpenSource,
  onToggleCanvasView,
  onOpenCompare,
  renderLeafActions,
  renderFindingActions,
  className = '',
}: TreeListProps) {
  const t = COPY[language]
  const dir = language === 'ar' ? 'rtl' : 'ltr'
  const branch = useMemo(() => activeBranchNodes(tree), [tree])
  const leafCount = useMemo(() => leaves(tree).length, [tree])

  return (
    <div
      dir={dir}
      lang={language}
      className={`bg-grid flex h-full w-full flex-col overflow-y-auto overscroll-y-contain ${className}`}
    >
      {/* Top toolbar */}
      {(onToggleCanvasView || onOpenCompare) && (
        <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 border-b border-border bg-bg/90 px-4 py-2.5 backdrop-blur-sm">
          <span className="text-caption font-semibold text-fg-muted">{t.tree.activePath}</span>
          <div className="flex items-center gap-2">
            {onToggleCanvasView && (
              <button
                type="button"
                onClick={onToggleCanvasView}
                className="hidden h-8 items-center gap-1.5 rounded-lg border border-border bg-bg-elevated px-2.5 text-caption font-medium text-fg shadow-card transition-colors hover:border-border-strong hover:bg-bg-subtle md:inline-flex"
              >
                <Network size={14} strokeWidth={1.8} aria-hidden />
                <span>{t.tree.canvasView}</span>
              </button>
            )}
            {onOpenCompare && leafCount > 0 && (
              <button
                type="button"
                onClick={onOpenCompare}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-primary-border bg-primary-tint px-2.5 text-caption font-semibold text-primary transition-colors hover:bg-primary-tint/80"
              >
                <Columns2 size={14} strokeWidth={1.8} aria-hidden />
                <span>{t.tree.compareScenarios}</span>
                <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-primary-bg px-1.5 py-px text-[11px] text-on-primary">
                  {leafCount}
                </span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Vertical path list */}
      <ol className="mx-auto flex w-full max-w-[680px] flex-col gap-3 px-4 py-5">
        {branch.map((node, index) => {
          const isActive = node.id === tree.activeId
          const nextNode = branch[index + 1]

          if (node.kind === 'root') {
            const Icon =
              node.data.task === 'brief'
                ? FilePenLine
                : node.data.task === 'document'
                  ? FileCheck2
                  : Scale
            return (
              <li key={node.id}>
                <button
                  type="button"
                  onClick={() => onSelectNode?.(node.id)}
                  className={`w-full rounded-xl border bg-bg-elevated p-4 text-start shadow-card transition-colors ${
                    isActive
                      ? 'border-primary-border ring-2 ring-primary/20'
                      : 'border-border hover:border-border-strong'
                  }`}
                >
                  <div className="mb-1.5 flex items-center gap-1.5 text-caption font-semibold text-primary">
                    <Icon size={14} strokeWidth={2} aria-hidden />
                    <span>{t.tree.situation}</span>
                  </div>
                  <p className="text-body font-medium text-fg">
                    <bdi>{node.data.text}</bdi>
                  </p>
                </button>
              </li>
            )
          }

          if (node.kind === 'question') {
            const answerBranches = children(tree, node.id).filter(
              (n): n is NodeOf<'answer'> => n.kind === 'answer',
            )
            const q = node.data
            return (
              <li key={node.id} className="space-y-2">
                <div
                  onClick={() => onSelectNode?.(node.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      onSelectNode?.(node.id)
                    }
                  }}
                  className={`rounded-xl border bg-bg-elevated p-4 text-start shadow-card transition-colors ${
                    isActive
                      ? 'border-primary ring-2 ring-primary/20'
                      : 'border-border hover:border-primary-border/70'
                  }`}
                >
                  <div className="mb-1.5 flex items-center gap-1.5 text-caption font-semibold text-primary">
                    <Diamond size={13} strokeWidth={2} aria-hidden />
                    <span>{t.tree.question}</span>
                  </div>

                  {node.status === 'error' ? (
                    <div className="flex items-center gap-2 text-small text-danger">
                      <AlertCircle size={14} aria-hidden />
                      <span>{node.error ?? t.tree.errorNode}</span>
                    </div>
                  ) : node.status === 'pending' || !q ? (
                    <div className="flex items-center gap-2 text-small text-fg-muted" aria-busy="true">
                      <Spinner size={12} />
                      <span>{t.tree.pendingQuestion}</span>
                    </div>
                  ) : (
                    <>
                      <p className="text-body font-semibold text-fg">
                        <bdi>{q.text}</bdi>
                      </p>
                      {q.why && (
                        <p className="mt-1 text-small text-fg-muted">
                          <bdi>{q.why}</bdi>
                        </p>
                      )}
                      <NodeCitationChips
                        citations={q.citations}
                        passages={q.passages}
                        language={language}
                        activeSourceId={activeSourceId}
                        onOpenSource={onOpenSource}
                        sourceLabel={t.source}
                      />
                    </>
                  )}

                  {/* Branch tabs for each answered path from this question */}
                  {answerBranches.length > 0 && (
                    <div
                      role="tablist"
                      aria-label={q?.text ?? t.tree.question}
                      className="mt-3 flex flex-wrap gap-1.5 border-t border-border pt-3"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {answerBranches.map((ans) => {
                        const selected = nextNode?.id === ans.id || tree.activeId === ans.id
                        return (
                          <button
                            key={ans.id}
                            type="button"
                            role="tab"
                            aria-selected={selected}
                            onClick={() => onSelectNode?.(branchTip(tree, ans.id))}
                            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-caption font-medium transition-colors ${
                              selected
                                ? 'border-primary bg-primary-bg text-on-primary'
                                : 'border-border bg-bg-subtle text-fg hover:border-border-strong'
                            }`}
                          >
                            {selected && <Check size={12} strokeWidth={2.2} aria-hidden />}
                            <bdi>{ans.data.answer}</bdi>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              </li>
            )
          }

          if (node.kind === 'answer') return null

          if (node.kind === 'leaf') {
            const record = node.data.result?.record
            const findingChildren = children(tree, node.id).filter(
              (n): n is NodeOf<'finding'> => n.kind === 'finding',
            )
            const kindLabel =
              node.data.task === 'brief'
                ? t.tree.draftResult
                : node.data.task === 'document'
                  ? t.tree.checkResult
                  : t.tree.result

            return (
              <li key={node.id} className="space-y-2.5">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectNode?.(node.id)}
                  onKeyDown={(e) => onKeyActivate(e, () => onSelectNode?.(node.id))}
                  className={`rounded-2xl border bg-bg-elevated text-start shadow-card transition-colors ${
                    isActive
                      ? 'border-primary ring-2 ring-primary/20'
                      : 'border-primary-border/80'
                  }`}
                >
                  <div className="flex items-center gap-2 rounded-t-[15px] border-b border-border bg-primary-tint/55 px-4 py-2.5">
                    <span className="inline-flex size-5 items-center justify-center rounded-full bg-primary-bg text-on-primary">
                      <Star size={12} className="fill-current" aria-hidden />
                    </span>
                    <span className="text-caption font-semibold text-primary">{kindLabel}</span>
                    {record?.refused && (
                      <span className="ms-auto">
                        <FindingTag status="refused" label={t.tree.refusedLeaf} />
                      </span>
                    )}
                  </div>

                  <div className="p-4">
                    {node.status === 'pending' ? (
                      <div className="space-y-2" aria-busy="true">
                        <div className="flex items-center gap-2 text-small text-fg-muted">
                          <Spinner size={12} />
                          <span>{t.tree.pendingLeaf}</span>
                        </div>
                        {node.data.steps.map((step) => (
                          <div key={`${step.index}-${step.kind}`} className="text-caption text-fg-muted">
                            {t.stepNames[step.kind] ?? step.title}
                          </div>
                        ))}
                      </div>
                    ) : node.status === 'error' ? (
                      <p className="text-small text-danger">{node.error ?? t.tree.errorNode}</p>
                    ) : record ? (
                      <>
                        <AnswerBody
                          result={node.data.result!}
                          size="sm"
                          ctx={resultCiteContext(node.data.result!, t.source, activeSourceId, onOpenSource)}
                        />
                        <NodeCitationChips
                          citations={record.citations}
                          passages={record.passages}
                          language={language}
                          activeSourceId={activeSourceId}
                          onOpenSource={onOpenSource}
                          sourceLabel={t.source}
                        />
                      </>
                    ) : null}

                    {node.status === 'ready' && renderLeafActions && (
                      <div className="mt-3 border-t border-border pt-3">{renderLeafActions(node)}</div>
                    )}
                  </div>
                </div>

                {findingChildren.length > 0 && (
                  <ul className="space-y-2 ps-4">
                    {findingChildren.map((fNode) => {
                      const f = fNode.data.finding
                      const Icon =
                        f.status === 'contradicted'
                          ? AlertCircle
                          : f.status === 'missing'
                            ? AlertTriangle
                            : CheckCircle2
                      return (
                        <li
                          key={fNode.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => onSelectNode?.(fNode.id)}
                          onKeyDown={(e) => onKeyActivate(e, () => onSelectNode?.(fNode.id))}
                          className={`rounded-xl border bg-bg-elevated p-3.5 text-start shadow-card ${
                            f.status === 'missing' ? 'border-dashed border-missing' : 'border-border'
                          }`}
                        >
                          <div className="mb-1.5 flex items-center gap-1.5">
                            <Icon size={14} aria-hidden />
                            <FindingTag status={f.status} label={t.findings[f.status]} />
                            {f.clause && (
                              <span className="ms-auto truncate text-caption text-fg-muted">
                                <bdi>{f.clause.title}</bdi>
                              </span>
                            )}
                          </div>
                          <p className="text-small text-fg">
                            <bdi>{f.issue || f.rule}</bdi>
                          </p>
                          <NodeCitationChips
                            citations={f.citations}
                            passages={f.passages}
                            language={language}
                            activeSourceId={activeSourceId}
                            onOpenSource={onOpenSource}
                            sourceLabel={t.source}
                          />
                          {renderFindingActions && (
                            <div className="mt-2.5 border-t border-border pt-2">
                              {renderFindingActions(fNode)}
                            </div>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                )}
              </li>
            )
          }

          return null
        })}
      </ol>
    </div>
  )
}
