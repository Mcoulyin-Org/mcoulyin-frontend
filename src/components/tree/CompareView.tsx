// CompareView: lists completed scenario leaves side by side with their path facts, outcome and articles.

import { ArrowUpRight, Star, X } from 'lucide-react'
import { type ReactNode, useEffect, useMemo } from 'react'
import type { Language } from '../../api/types'
import { COPY } from '../../i18n'
import type { Source } from '../../lib/citations'
import { factsTo, leaves, type NodeOf, type Tree } from '../../lib/tree'
import { FindingTag } from '../ui'
import { AnswerBody } from '../Results'
import { resultCiteContext } from './nodes/nodeHelpers'
import { NodeCitationChips } from './nodes/shared'

export interface CompareViewProps {
  tree: Tree
  language: Language
  activeSourceId?: string | null
  onOpenSource?: (source: Source) => void
  onSelectLeaf?: (leafId: string) => void
  onClose?: () => void
  renderLeafActions?: (node: NodeOf<'leaf'>) => ReactNode
  className?: string
}

export function CompareView({
  tree,
  language,
  activeSourceId,
  onOpenSource,
  onSelectLeaf,
  onClose,
  renderLeafActions,
  className = '',
}: CompareViewProps) {
  const t = COPY[language]
  const dir = language === 'ar' ? 'rtl' : 'ltr'

  const readyLeaves = useMemo(
    () => leaves(tree).filter((leaf) => leaf.data.result !== null),
    [tree],
  )

  useEffect(() => {
    if (!onClose) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <section
      dir={dir}
      lang={language}
      aria-label={t.tree.compareTitle}
      className={`bg-grid flex h-full w-full flex-col overflow-hidden ${className}`}
    >
      {/* Header */}
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border bg-bg-elevated/95 px-5 py-3.5 backdrop-blur-sm">
        <div className="min-w-0">
          <h2 className="text-body-lg font-semibold text-fg">{t.tree.compareTitle}</h2>
          <p className="text-caption text-fg-muted">{t.tree.compareSubtitle(readyLeaves.length)}</p>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label={t.tree.closeCompare}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-bg-subtle px-3 text-caption font-medium text-fg transition-colors hover:border-border-strong hover:bg-bg-muted"
          >
            <X size={14} strokeWidth={2} aria-hidden />
            <span>{t.tree.backToTree}</span>
          </button>
        )}
      </header>

      {/* Columns */}
      <div className="flex-1 overflow-auto p-5">
        {readyLeaves.length === 0 ? (
          <div className="mx-auto my-12 max-w-md rounded-2xl border border-border bg-bg-elevated p-6 text-center shadow-card">
            <p className="text-body text-fg-muted">{t.tree.compareEmpty}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {readyLeaves.map((leaf, idx) => {
              const facts = leaf.data.facts.length ? leaf.data.facts : factsTo(tree, leaf.id)
              const record = leaf.data.result!.record
              const isActive = leaf.id === tree.activeId

              return (
                <article
                  key={leaf.id}
                  className={`flex flex-col rounded-2xl border bg-bg-elevated shadow-card transition-colors ${
                    isActive ? 'border-primary ring-2 ring-primary/20' : 'border-border'
                  }`}
                >
                  {/* Card header */}
                  <div className="flex flex-wrap items-center gap-2 rounded-t-[15px] border-b border-border bg-primary-tint/50 px-4 py-3">
                    <span className="inline-flex size-5 items-center justify-center rounded-full bg-primary-bg text-on-primary">
                      <Star size={11} className="fill-current" aria-hidden />
                    </span>
                    <h3 className="text-small font-semibold whitespace-nowrap text-primary">
                      {t.tree.scenarioLabel(idx + 1)}
                    </h3>
                    {record.refused && (
                      <FindingTag status="refused" label={t.tree.refusedLeaf} />
                    )}
                    {onSelectLeaf && (
                      <button
                        type="button"
                        onClick={() => onSelectLeaf(leaf.id)}
                        className="ms-auto inline-flex items-center gap-1 rounded-md px-2 py-1 text-caption font-medium whitespace-nowrap text-primary transition-colors hover:bg-primary-tint"
                      >
                        <span>{t.tree.openScenario}</span>
                        <ArrowUpRight size={13} aria-hidden />
                      </button>
                    )}
                  </div>

                  {/* Path facts */}
                  <div className="border-b border-border bg-bg-subtle/60 px-4 py-3">
                    <h4 className="mb-2 text-caption font-semibold text-fg-muted">
                      {t.tree.factsHeading}
                    </h4>
                    {facts.length === 0 ? (
                      <p className="text-caption text-fg-muted">{t.tree.noFacts}</p>
                    ) : (
                      <dl className="space-y-1.5">
                        {facts.map((fact, fIdx) => (
                          <div
                            key={`${fIdx}-${fact.question}`}
                            className="flex flex-col gap-0.5 text-caption"
                          >
                            <dt className="text-fg-muted">
                              <bdi>{fact.question}</bdi>
                            </dt>
                            <dd className="inline-flex self-start rounded-full border border-primary-border/60 bg-primary-tint/60 px-2.5 py-0.5 font-medium text-primary">
                              <bdi>{fact.answer}</bdi>
                            </dd>
                          </div>
                        ))}
                      </dl>
                    )}
                  </div>

                  {/* Outcome */}
                  <div className="flex-1 px-4 py-3.5">
                    <h4 className="mb-1.5 text-caption font-semibold text-fg-muted">
                      {leaf.data.task === 'brief'
                        ? t.tree.draftResult
                        : leaf.data.task === 'document'
                          ? t.tree.checkResult
                          : t.tree.outcomeHeading}
                    </h4>
                    <AnswerBody
                      result={leaf.data.result!}
                      size="sm"
                      ctx={resultCiteContext(leaf.data.result!, t.source, activeSourceId, onOpenSource)}
                    />
                  </div>

                  {/* Citations */}
                  <div className="border-t border-border px-4 py-3">
                    <h4 className="text-caption font-semibold text-fg-muted">
                      {t.tree.articlesHeading}
                    </h4>
                    {record.citations.length > 0 ? (
                      <NodeCitationChips
                        citations={record.citations}
                        passages={record.passages}
                        language={language}
                        activeSourceId={activeSourceId}
                        onOpenSource={onOpenSource}
                        sourceLabel={t.source}
                      />
                    ) : (
                      <p className="mt-1 text-caption text-fg-muted">{t.noSourceYet}</p>
                    )}

                    {renderLeafActions && (
                      <div className="mt-3 border-t border-border pt-2.5">
                        {renderLeafActions(leaf)}
                      </div>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
