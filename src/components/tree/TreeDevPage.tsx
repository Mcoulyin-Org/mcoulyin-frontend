// Development only (`npm run dev`, then /?tree): the question panel on its own, beside a plain
// outline of the tree that stands in for the canvas until it lands. Run with VITE_INTERVIEW_MOCK=1
// to answer from the fictional demo script without the back-end. Not shipped: main.tsx loads it
// only in dev, so its labels are not in i18n.

import { useEffect, useState } from 'react'
import { DEMO_ROOT_TEXT, DEMO_TREE } from '../../fixtures/tree-demo'
import type { Lang } from '../../i18n'
import { INTERVIEW_MOCK } from '../../config'
import * as T from '../../lib/tree'
import { useTheme } from '../../lib/theme'
import { useTreeSession } from '../../lib/useTree'
import { QuestionPanel } from './QuestionPanel'

export default function TreeDevPage() {
  const [lang, setLang] = useState<Lang>('fr')
  const [theme, toggleTheme] = useTheme()
  const [openPassage, setOpenPassage] = useState<string | null>(null)
  const session = useTreeSession(DEMO_TREE)
  const { tree } = session

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
  }, [lang])

  const button =
    'h-8 rounded-md border border-border-strong bg-bg px-3 text-small transition-colors hover:bg-bg-subtle'

  return (
    <div className="flex h-full flex-col bg-bg text-fg">
      <header className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-2">
        <strong className="me-2 text-small">Tree dev page</strong>
        <span className="text-caption text-fg-muted">{INTERVIEW_MOCK ? 'mock interview' : 'live API'}</span>
        <div className="flex-1" />
        <button type="button" className={button} onClick={() => session.start({ task: 'question', text: DEMO_ROOT_TEXT })}>
          New demo interview
        </button>
        <button type="button" className={button} onClick={() => session.reset()}>
          Clear
        </button>
        <button type="button" className={button} onClick={() => setLang(lang === 'fr' ? 'ar' : 'fr')}>
          {lang === 'fr' ? 'العربية' : 'Français'}
        </button>
        <button type="button" className={button} onClick={() => toggleTheme()}>
          {theme === 'dark' ? 'Light' : 'Dark'}
        </button>
      </header>
      {tree ? (
        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          <main className="min-h-0 flex-1 overflow-auto p-5">
            <Outline tree={tree} id={tree.rootId} onSelect={session.select} />
            {openPassage && (
              <p className="mt-6 text-caption text-fg-muted">
                Opened passage: <code className="font-mono">{openPassage}</code>
              </p>
            )}
          </main>
          <QuestionPanel
            tree={tree}
            errors={session.errors}
            lang={lang}
            openPassageId={openPassage}
            onAnswer={session.answer}
            onAnswerNow={session.answerNow}
            onRetry={session.retry}
            onOpenPassage={setOpenPassage}
          />
        </div>
      ) : (
        <p className="p-5 text-small text-fg-muted">No tree. Start a demo interview.</p>
      )}
    </div>
  )
}

function label(node: T.TreeNode): string {
  switch (node.kind) {
    case 'root':
      return node.data.text
    case 'question':
      return node.data?.text ?? (node.status === 'error' ? '(error)' : '…')
    case 'answer':
      return `→ ${node.data.answer}`
    case 'leaf':
      return `★ ${node.data.task} leaf · ${node.data.facts.length} facts · ${node.status}`
    case 'finding':
      return `! ${node.data.finding.issue}`
  }
}

function Outline({ tree, id, onSelect }: { tree: T.Tree; id: string; onSelect: (id: string) => void }) {
  const node = tree.nodes[id]
  const onPath = T.activePath(tree).has(id)
  return (
    <div>
      <button
        type="button"
        onClick={() => onSelect(id)}
        className={`rounded px-1.5 py-0.5 text-start text-small hover:bg-bg-muted ${
          tree.activeId === id ? 'bg-primary-tint text-primary' : onPath ? 'font-medium' : 'text-fg-muted'
        }`}
        dir="auto"
      >
        {label(node)}
      </button>
      <div className="ms-4 border-s border-border ps-2">
        {T.children(tree, id).map((child) => (
          <Outline key={child.id} tree={tree} id={child.id} onSelect={onSelect} />
        ))}
      </div>
    </div>
  )
}
