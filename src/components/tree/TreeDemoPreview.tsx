// Dev-only interactive preview harness (?tree-demo=1) for verifying TreeCanvas, TreeList and
// CompareView in French (LR), Arabic (RL), light and dark modes against the shared DEMO_TREE fixture.

import { GitBranchPlus, Languages, Moon, RotateCcw, Sun } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Language } from '../../api/types'
import { DEMO_TREE } from '../../fixtures/tree-demo'
import { formatCitation, type Source } from '../../lib/citations'
import { addLeaf, addLeafStep, answer, finishLeaf, setActive, type Tree } from '../../lib/tree'
import { CompareView } from './CompareView'
import { TreeCanvas } from './TreeCanvas'
import { TreeList } from './TreeList'

type ViewMode = 'canvas' | 'list' | 'compare'

export default function TreeDemoPreview() {
  const [lang, setLang] = useState<Language>('fr')
  const [dark, setDark] = useState(false)
  const [view, setView] = useState<ViewMode>('canvas')
  const [tree, setTree] = useState<Tree>(DEMO_TREE)
  const [openedSource, setOpenedSource] = useState<Source | null>(null)

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
  }, [dark, lang])

  const reset = () => {
    setTree(DEMO_TREE)
    setOpenedSource(null)
  }

  /** Simulate answering the active question with a new sibling branch and live pending -> ready leaf. */
  const simulateBranch = () => {
    const active = tree.nodes[tree.activeId]
    const targetQuestionId =
      active && active.kind === 'question' && active.status === 'ready' ? active.id : 'q3'
    const label = lang === 'ar' ? 'لا، مجرد استخلاف' : 'Non, un remplacement'
    const { tree: t1, id: answerNodeId } = answer(tree, targetQuestionId, { text: label })
    const { tree: t2, id: leafId } = addLeaf(t1, answerNodeId, 'question')
    const t3 = addLeafStep(t2, leafId, {
      index: 0,
      kind: 'search',
      title: 'search',
      detail: {},
      passages: [],
      llm_calls: 0,
      duration_ms: 0,
    })
    setTree(t3)

    window.setTimeout(() => {
      setTree((current) =>
        finishLeaf(current, leafId, {
          record: {
            id: leafId,
            answer:
              lang === 'ar'
                ? 'في حالة الاستخلاف المؤقت، يجوز تجديد العقد محدد المدة في حدود السقف التنظيمي (المرسوم التنفيذي رقم 25-9002، المادة 3).'
                : 'Pour un remplacement temporaire, le renouvellement reste envisageable dans le respect du plafond réglementaire (Décret exécutif n° 25-9002, art. 3).',
            refused: false,
            citations: [
              {
                text: lang === 'ar' ? 'المرسوم التنفيذي رقم 25-9002' : 'Décret exécutif n° 25-9002',
                article: '3',
              },
            ],
            passages: ['f2025090.dex-25-9002.art3.0'],
          },
          trace: {
            task_id: leafId,
            task_kind: 'question',
            language: lang,
            model: 'demo',
            steps: [],
            outcome: 'answered',
            llm_calls: 0,
            prompt_tokens: 0,
            completion_tokens: 0,
            duration_ms: 520,
          },
        }),
      )
    }, 900)
  }

  return (
    <div className="flex h-dvh w-screen flex-col bg-bg text-fg">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border bg-bg-elevated px-4 py-2.5">
        <div className="flex items-center gap-2 text-small font-semibold">
          <span className="rounded-md bg-primary-tint px-2 py-0.5 text-caption text-primary">
            Tree Demo
          </span>
          <span className="text-fg-muted">active: {tree.activeId}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={simulateBranch}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary-bg px-3 text-caption font-medium text-on-primary hover:bg-primary-bg-hover"
          >
            <GitBranchPlus size={14} aria-hidden />
            <span>{lang === 'ar' ? 'إضافة فرع تجريبي' : 'Simuler une branche'}</span>
          </button>

          <button
            type="button"
            onClick={() => setLang((l) => (l === 'fr' ? 'ar' : 'fr'))}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-bg-subtle px-2.5 text-caption font-medium text-fg hover:bg-bg-muted"
          >
            <Languages size={14} aria-hidden />
            <span>{lang === 'fr' ? 'العربية (RL)' : 'Français (LR)'}</span>
          </button>

          <button
            type="button"
            onClick={() => setDark((d) => !d)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-bg-subtle px-2.5 text-caption font-medium text-fg hover:bg-bg-muted"
          >
            {dark ? <Sun size={14} aria-hidden /> : <Moon size={14} aria-hidden />}
            <span>{dark ? 'Light' : 'Dark'}</span>
          </button>

          <button
            type="button"
            onClick={reset}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-bg-subtle px-2.5 text-caption font-medium text-fg hover:bg-bg-muted"
          >
            <RotateCcw size={13} aria-hidden />
            <span>Reset</span>
          </button>
        </div>
      </header>

      <main className="relative min-h-0 flex-1">
        {view === 'canvas' && (
          <TreeCanvas
            tree={tree}
            language={lang}
            activeSourceId={openedSource?.passageId ?? null}
            onSelectNode={(id) => setTree((t) => setActive(t, id))}
            onOpenSource={(src) => setOpenedSource(src)}
            onToggleListView={() => setView('list')}
            onOpenCompare={() => setView('compare')}
          />
        )}

        {view === 'list' && (
          <TreeList
            tree={tree}
            language={lang}
            activeSourceId={openedSource?.passageId ?? null}
            onSelectNode={(id) => setTree((t) => setActive(t, id))}
            onOpenSource={(src) => setOpenedSource(src)}
            onToggleCanvasView={() => setView('canvas')}
            onOpenCompare={() => setView('compare')}
          />
        )}

        {view === 'compare' && (
          <CompareView
            tree={tree}
            language={lang}
            activeSourceId={openedSource?.passageId ?? null}
            onOpenSource={(src) => setOpenedSource(src)}
            onSelectLeaf={(leafId) => {
              setTree((t) => setActive(t, leafId))
              setView('canvas')
            }}
            onClose={() => setView('canvas')}
          />
        )}

        {openedSource && (
          <div className="fixed end-4 bottom-4 z-20 flex items-center gap-3 rounded-xl border border-primary-border bg-bg-elevated px-3.5 py-2.5 text-caption shadow-pop">
            <div>
              <div className="font-semibold text-primary">
                <bdi>{formatCitation(openedSource.citation, lang)}</bdi>
              </div>
              <div className="font-mono text-[11px] text-fg-muted" dir="ltr">
                {openedSource.passageId ?? 'no passage id'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpenedSource(null)}
              className="rounded-md px-2 py-1 text-fg-muted hover:bg-bg-muted hover:text-fg"
            >
              ×
            </button>
          </div>
        )}
      </main>
    </div>
  )
}
