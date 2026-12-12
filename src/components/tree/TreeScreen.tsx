// The scenario tree screen: the tree on the canvas side, the question panel on the end side
// (right in French, left in Arabic). Opened from the home input when SCENARIO_TREE is on. A draft
// leaf opens in the draft editor on the canvas side, its placeholders as fields to fill.

import { ArrowLeft, Search } from 'lucide-react'
import { useState } from 'react'
import { COPY, type Lang } from '../../i18n'
import type { TreeSession } from '../../lib/useTree'
import { Editor } from '../DraftWorkspace'
import { QuestionPanel } from './QuestionPanel'
import { TreeOutline } from './TreeOutline'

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
  return (
    <main className="flex min-h-0 min-w-0 flex-1 flex-col">
      <header className="hidden h-14 shrink-0 items-center gap-3 border-b border-border bg-bg/85 px-5 backdrop-blur-sm md:flex">
        <h1 className="truncate text-[15px] leading-[22px] font-medium">
          {root.kind === 'root' ? t.modeTitles[root.data.task] : t.tree.canvas}
        </h1>
        <div className="flex-1" />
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
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        {draft ? (
          <section aria-label={t.draftPane} className="bg-grid flex min-h-0 min-w-0 flex-1 flex-col">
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
        ) : (
          <section aria-label={t.tree.canvas} className="bg-grid min-h-0 flex-1 overflow-auto p-5 md:p-7">
            <TreeOutline tree={tree} lang={lang} onSelect={session.select} />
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
        />
      </div>
    </main>
  )
}
