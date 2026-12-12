// The scenario tree screen: the tree on the canvas side, the question panel on the end side
// (right in French, left in Arabic). Opened from the home input when SCENARIO_TREE is on.

import { Search } from 'lucide-react'
import { COPY, type Lang } from '../../i18n'
import type { TreeSession } from '../../lib/useTree'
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
        <section aria-label={t.tree.canvas} className="bg-grid min-h-0 flex-1 overflow-auto p-5 md:p-7">
          <TreeOutline tree={tree} lang={lang} onSelect={session.select} />
        </section>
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
        />
      </div>
    </main>
  )
}
