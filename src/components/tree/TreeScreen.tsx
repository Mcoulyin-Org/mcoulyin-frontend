// The scenario tree screen: the tree on the canvas side, the question panel on the end side
// (right in French, left in Arabic). Opened from the home input when SCENARIO_TREE is on. The
// canvas side shows the tree as a canvas, as a list (always on phones) or as a comparison of the
// finished scenarios; a draft leaf opens there in the draft editor, its placeholders as fields.

import { ArrowLeft, Columns2, Search } from 'lucide-react'
import { useCallback, useState } from 'react'
import { COPY, type Lang } from '../../i18n'
import type { Source } from '../../lib/citations'
import { leaves, scenarioCount } from '../../lib/tree'
import type { TreeSession } from '../../lib/useTree'
import { Editor } from '../DraftWorkspace'
import { CompareView } from './CompareView'
import { QuestionPanel } from './QuestionPanel'
import { TreeCanvas } from './TreeCanvas'
import { TreeList } from './TreeList'

type View = 'canvas' | 'list' | 'compare'

export function TreeScreen({
  session,
  lang,
  openPassageId,
  onOpenPassage,
  onOpenLookup,
}: {
  session: TreeSession & { tree: NonNullable<TreeSession['tree']> }
  lang: Lang
  openPassageId: string | null
  onOpenPassage: (passageId: string) => void
  onOpenLookup: () => void
}) {
  const t = COPY[lang]
  const { tree } = session
  const root = tree.nodes[tree.rootId]
  const [draftId, setDraftId] = useState<string | null>(null)
  // The draft shows while its leaf is the active node; the tree comes back otherwise.
  const leaf = draftId === tree.activeId ? tree.nodes[draftId] : undefined
  const draft = leaf?.kind === 'leaf' && leaf.data.result ? { leaf, result: leaf.data.result } : null
  const [view, setView] = useState<View>('canvas')
  const finished = leaves(tree).filter((l) => l.data.result).length
  const questions = Object.values(tree.nodes).filter((n) => n.kind === 'question' && n.data).length
  const { select } = session
  const openSource = useCallback((source: Source) => {
    if (source.passageId) onOpenPassage(source.passageId)
  }, [onOpenPassage])
  const shared = { tree, language: lang, activeSourceId: openPassageId, onSelectNode: select, onOpenSource: openSource }
  const compare = finished > 1 ? () => setView('compare') : undefined
  return (
    <main className="flex min-h-0 min-w-0 flex-1 flex-col">
      <header className="hidden h-14 shrink-0 items-center gap-3 border-b border-border bg-bg/85 px-5 backdrop-blur-sm md:flex">
        <h1 className="min-w-0 truncate text-[15px] leading-[22px] font-medium">
          <bdi>{root.kind === 'root' ? root.data.text : t.tree.canvas}</bdi>
        </h1>
        <span className="shrink-0 text-caption text-fg-muted">
          {t.tree.questionsCount(questions)} · {t.tree.scenarios(scenarioCount(tree))}
        </span>
        <div className="flex-1" />
        {compare && view !== 'compare' && (
          <button
            type="button"
            onClick={compare}
            className="flex h-9 shrink-0 items-center gap-2 rounded-[10px] border border-border bg-bg-elevated px-3.5 text-[13.5px] font-medium shadow-xs transition-colors duration-150 hover:bg-bg-subtle"
          >
            <Columns2 size={15} strokeWidth={1.7} />
            {t.tree.compareScenarios} ({finished})
          </button>
        )}
        <button
          type="button"
          onClick={onOpenLookup}
          aria-label={t.idLookup}
          title={`${t.idLookup} (⌘K)`}
          className="flex size-9 items-center justify-center rounded-[10px] text-fg-icon transition-colors duration-150 hover:bg-bg-muted hover:text-fg"
        >
          <Search size={18} strokeWidth={1.6} />
        </button>
      </header>
      {/* Phones: one scrolling column, the tree side above the panel, each at its natural height. */}
      <div className="flex min-h-0 flex-1 flex-col max-md:overflow-y-auto md:flex-row">
        {draft ? (
          <section aria-label={t.draftPane} className="bg-grid flex min-h-0 min-w-0 flex-1 flex-col max-md:flex-none">
            <button
              type="button"
              onClick={() => setDraftId(null)}
              className="flex h-10 shrink-0 items-center gap-2 border-b border-border px-4 text-small text-fg-muted transition-colors duration-150 hover:text-fg md:px-7"
            >
              <ArrowLeft size={16} strokeWidth={1.6} className="rtl:-scale-x-100" />
              {t.tree.backToTree}
            </button>
            <Editor
              result={draft.result}
              lang={lang}
              ctx={{
                citations: draft.result.record.citations,
                passages: draft.result.record.passages,
                numbering: new Map(),
                activeId: openPassageId,
                onOpen: (source) => source.passageId && onOpenPassage(source.passageId),
                label: t.source,
                language: draft.result.trace.language,
              }}
              onOpenPassage={onOpenPassage}
              values={draft.leaf.data.values}
              onValues={(values) => session.setValues(draft.leaf.id, values)}
            />
          </section>
        ) : view === 'compare' ? (
          <CompareView
            {...shared}
            className="min-h-0 flex-1 max-md:flex-none"
            onClose={() => setView('canvas')}
            onSelectLeaf={(id) => {
              select(id)
              setView('canvas')
            }}
          />
        ) : (
          <section aria-label={t.tree.canvas} className="flex min-h-0 min-w-0 flex-1 flex-col max-md:flex-none">
            {view === 'canvas' && (
              <TreeCanvas {...shared} className="min-h-0 flex-1 max-md:hidden" onToggleListView={() => setView('list')} />
            )}
            <TreeList
              {...shared}
              className={view === 'canvas' ? 'md:hidden' : ''}
              onToggleCanvasView={() => setView('canvas')}
              // Phones have no header, so their list carries the compare button.
              onOpenCompare={view === 'canvas' ? compare : undefined}
            />
          </section>
        )}
        <QuestionPanel
          tree={tree}
          errors={session.errors}
          lang={lang}
          openPassageId={openPassageId}
          onAnswer={session.answer}
          onAnswerNow={session.answerNow}
          onRetry={session.retry}
          onAct={session.act}
          onOpenPassage={onOpenPassage}
          onOpenDraft={setDraftId}
          onValues={session.setValues}
        />
      </div>
    </main>
  )
}
