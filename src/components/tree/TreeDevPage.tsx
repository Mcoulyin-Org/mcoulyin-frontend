// Development only (`npm run dev`, then /?tree): the question panel beside the tree canvas, on the
// demo tree, without the rest of the app. Run with VITE_INTERVIEW_MOCK=1
// to answer from the fictional demo script without the back-end. Not shipped: main.tsx loads it
// only in dev, so its labels are not in i18n.

import { useEffect, useState } from 'react'
import { DEMO_ROOT_TEXT, DEMO_TREE } from '../../fixtures/tree-demo'
import type { Lang } from '../../i18n'
import { INTERVIEW_MOCK } from '../../config'
import { useTheme } from '../../lib/theme'
import { useTreeSession } from '../../lib/useTree'
import { QuestionPanel } from './QuestionPanel'
import { TreeCanvas } from './TreeCanvas'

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
          <main className="relative flex min-h-0 flex-1 flex-col">
            <TreeCanvas tree={tree} language={lang} onSelectNode={session.select} />
            {openPassage && (
              <p className="absolute end-4 top-4 text-caption text-fg-muted">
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
            onAct={session.act}
            onOpenPassage={setOpenPassage}
            onValues={session.setValues}
          />
        </div>
      ) : (
        <p className="p-5 text-small text-fg-muted">No tree. Start a demo interview.</p>
      )}
    </div>
  )
}
