// The app shell (Design.md §7.1): rail · main (home, header, thread, composer) · side panel.

import { FileCheck, History, MessageSquare, PanelRight, Pencil, Plus, Search } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { runTask } from './api/client'
import {
  type DraftResult,
  type Finding,
  type TaskInput,
  type TaskResult,
  type TraceStep,
} from './api/types'
import type { CiteContext } from './components/CitedText'
import { AnswerBody, FindingsBody } from './components/Results'
import { ProgressSteps, Section, SidePanel, SourceSection } from './components/SidePanel'
import { CheckStart } from './components/CheckStart'
import { Composer } from './components/Composer'
import { DraftWorkspace } from './components/DraftWorkspace'
import { HistoryPage } from './components/HistoryPage'
import { Home } from './components/Home'
import { TaskError } from './components/TaskError'
import { LookupDialog } from './components/LookupDialog'
import { FindingTag, Logo, Spinner } from './components/ui'
import { APP_NAME, USE_MOCK } from './config'
import { COPY, type Lang, type Mode } from './i18n'
import { formatRefs, segment, sourceList, type Source } from './lib/citations'
import { finalDetail, orderFindings } from './lib/result'
import { addToHistory, historyInput, loadHistory, type HistoryEntry } from './lib/history'
import { runningStep } from './lib/steps'

interface Run {
  input: TaskInput
  steps: TraceStep[]
  result: TaskResult | null
  error: Error | null
}

const MODE_ICONS = { question: MessageSquare, document: FileCheck, brief: Pencil }

/** Under 1024px the side panel is an overlay, so it only opens on its own where it has room. */
const panelHasRoom = () => window.matchMedia('(min-width: 1024px)').matches

/** Every text that carries citations, so markers are numbered once, in reading order. */
function citedTexts(result: TaskResult): string[] {
  if (result.trace.task_kind === 'document') {
    const findings = orderFindings(finalDetail<{ findings: Finding[] }>(result)?.findings ?? [])
    return findings.map((f) => `(${formatRefs(f.citations, result.trace.language)})`)
  }
  if (result.trace.task_kind === 'brief') {
    const draft = finalDetail<DraftResult>(result)
    return [draft?.document ?? result.record.answer, ...(draft?.notes ?? [])]
  }
  return result.record.answer.split(/\n{2,}/)
}

export default function App() {
  const [lang, setLang] = useState<Lang>('fr')
  const [mode, setMode] = useState<Mode>('question')
  const [run, setRun] = useState<Run | null>(null)
  const [draft, setDraft] = useState('')
  const [panelOpen, setPanelOpen] = useState(panelHasRoom)
  const [openId, setOpenId] = useState<string | null>(null)
  const [lookupOpen, setLookupOpen] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [history, setHistory] = useState<HistoryEntry[]>(loadHistory)
  const controller = useRef<AbortController | null>(null)
  const t = COPY[lang]

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
    document.title = APP_NAME
  }, [lang])

  // Cmd/Ctrl+K opens the passage lookup from anywhere (S-FR-Lookup).
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setLookupOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const running = !!run && !run.result && !run.error
  // Empty states (C1-Home, S-FR-CheckEmpty) have no side panel: it opens with a task or a lookup.
  // Drafting shows its steps in the conversation column, so its panel opens only for a source.
  const drafting = mode === 'brief'
  const hasPanel = !showHistory && (drafting ? !!openId : !!run || !!openId)
  const checkStart = mode === 'document' && !run
  const home = mode === 'question' && !run

  const start = async (input: TaskInput) => {
    controller.current?.abort()
    const abort = new AbortController()
    controller.current = abort
    setOpenId(null)
    setPanelOpen(panelHasRoom())
    setMode(input.kind)
    setRun({ input, steps: [], result: null, error: null })
    try {
      const result = await runTask(
        input,
        (step) => setRun((r) => (r && r.input === input ? { ...r, steps: [...r.steps, step] } : r)),
        abort.signal,
      )
      setRun((r) => (r && r.input === input ? { ...r, steps: result.trace.steps, result } : r))
      setHistory((entries) => addToHistory(input, result, entries))
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
      setRun((r) => (r && r.input === input ? { ...r, error: e as Error } : r))
    }
  }

  const stop = () => {
    controller.current?.abort() // the API cancels the task when the stream closes
    setRun(null)
  }

  // "+" always lands on the empty home screen, whatever mode or task was open.
  const newTask = () => {
    setShowHistory(false)
    controller.current?.abort()
    setRun(null)
    setOpenId(null)
    setDraft('')
    setMode('question')
  }

  const toggleLang = () => setLang(lang === 'fr' ? 'ar' : 'fr')

  const chooseMode = (next: Mode) => {
    if (next !== mode) newTask()
    setShowHistory(false)
    setMode(next)
  }

  const openHistory = () => {
    controller.current?.abort()
    setOpenId(null)
    setShowHistory(true)
  }

  /** Shows a stored task as it ended, in its mode, with its sources. */
  const reopen = (entry: HistoryEntry) => {
    controller.current?.abort()
    setShowHistory(false)
    setMode(entry.kind === 'question' ? 'question' : entry.kind)
    setOpenId(null)
    setPanelOpen(panelHasRoom())
    setRun({ input: historyInput(entry), steps: entry.result.trace.steps, result: entry.result, error: null })
  }

  // Number the sources once per result, in reading order, for the markers and the pager.
  const { numbering, sources } = useMemo(() => {
    const numbering = new Map<string, number>()
    if (!run?.result) return { numbering, sources: [] as Source[] }
    const { citations, passages } = run.result.record
    for (const text of citedTexts(run.result)) segment(text, citations, passages, numbering)
    return { numbering, sources: sourceList(numbering, citations, passages) }
  }, [run?.result])

  const openSource = (source: Source) => {
    if (!source.passageId) return
    setOpenId(source.passageId)
    setPanelOpen(true)
  }

  const ctx: CiteContext | null = run?.result
    ? {
        citations: run.result.record.citations,
        passages: run.result.record.passages,
        numbering,
        activeId: openId,
        onOpen: openSource,
        label: t.source,
        language: run.result.trace.language,
      }
    : null

  const openPassage = (id: string) => {
    setShowHistory(false)
    setOpenId(id)
    setPanelOpen(true)
    setLookupOpen(false)
  }

  const askAbout = (question: string) => {
    chooseMode('question')
    setDraft(question)
    setLookupOpen(false)
  }

  return (
    <div className="flex h-full flex-col md:flex-row">
      {/* Rail, a bottom tab bar under 768px */}
      <nav className="order-last flex h-14 w-full shrink-0 flex-row items-center justify-center gap-0.5 border-t border-border bg-bg-subtle px-1.5 md:order-first md:h-full md:w-16 md:flex-col md:gap-1.5 md:border-t-0 md:border-e md:px-0 md:py-4">
        <div className="hidden md:block">
          <Logo />
        </div>
        <button
          type="button"
          onClick={newTask}
          aria-label={t.newTask}
          title={t.newTask}
          className="flex size-10 items-center justify-center rounded-md border border-border bg-bg text-fg-icon hover:bg-bg-muted md:mt-[18px] md:mb-2.5"
        >
          <Plus size={18} strokeWidth={1.7} />
        </button>
        {(Object.keys(MODE_ICONS) as Mode[]).map((key) => {
          const Icon = MODE_ICONS[key]
          return (
            <button
              key={key}
              type="button"
              onClick={() => chooseMode(key)}
              aria-current={!showHistory && mode === key ? 'page' : undefined}
              aria-label={t.modeTitles[key]}
              title={t.modeTitles[key]}
              className={`flex size-10 items-center justify-center rounded-md text-fg-icon ${
                !showHistory && mode === key ? 'bg-bg-active' : 'hover:bg-bg-muted'
              }`}
            >
              <Icon size={20} strokeWidth={1.6} />
            </button>
          )
        })}
        <button
          type="button"
          onClick={openHistory}
          aria-current={showHistory ? 'page' : undefined}
          aria-label={t.history}
          title={t.history}
          className={`flex size-10 items-center justify-center rounded-md text-fg-icon ${
            showHistory ? 'bg-bg-active' : 'hover:bg-bg-muted'
          }`}
        >
          <History size={20} strokeWidth={1.6} />
        </button>
        <div className="hidden flex-1 md:block" />
        <button
          type="button"
          onClick={toggleLang}
          aria-label={t.switchLang}
          title={t.switchLang}
          className="flex size-10 items-center justify-center rounded-md text-[13px] font-semibold text-fg-icon hover:bg-bg-muted"
        >
          {lang === 'fr' ? 'FR' : 'ع'}
        </button>
      </nav>

      {showHistory ? (
        <HistoryPage
          entries={history}
          lang={lang}
          onOpen={reopen}
          onOpenPassage={openPassage}
          onNewTask={newTask}
        />
      ) : drafting ? (
        <DraftWorkspace
          run={run}
          lang={lang}
          ctx={ctx}
          running={running}
          draft={draft}
          setDraft={setDraft}
          onSubmit={start}
          onStop={stop}
          onRetry={() => run && start(run.input)}
          onOpenPassage={(id) => {
            setOpenId(id)
            setPanelOpen(true)
          }}
        />
      ) : home ? (
        <Home
          lang={lang}
          draft={draft}
          setDraft={setDraft}
          onSubmit={start}
          onChooseMode={chooseMode}
          onToggleLang={toggleLang}
          onOpenLookup={() => setLookupOpen(true)}
        />
      ) : (
        <main className="flex min-h-0 min-w-0 flex-1 flex-col">
          <header className="flex h-14 shrink-0 items-center gap-3 border-b border-border px-4 sm:px-5">
            <h1 className="truncate text-[15px] leading-[22px] font-medium">
              {checkStart ? t.newCheck : t.modeTitles[mode]}
            </h1>
            {USE_MOCK && (
              <span className="rounded-sm bg-bg-muted px-1.5 text-caption text-fg-muted" dir="ltr">
                mock
              </span>
            )}
            <div className="flex-1" />
            <button
              type="button"
              onClick={() => setLookupOpen(true)}
              aria-label={t.idLookup}
              title={`${t.idLookup} (⌘K)`}
              className="flex size-9 items-center justify-center rounded-md text-fg-icon hover:bg-bg-muted"
            >
              <Search size={18} strokeWidth={1.6} />
            </button>
            {hasPanel && (
              <button
                type="button"
                onClick={() => setPanelOpen(!panelOpen)}
                aria-label={panelOpen ? t.closePanel : t.openPanel}
                aria-pressed={panelOpen}
                className="flex size-9 items-center justify-center rounded-md text-fg-icon hover:bg-bg-muted"
              >
                <PanelRight size={18} strokeWidth={1.6} className="rtl:-scale-x-100" />
              </button>
            )}
          </header>

          <div className="flex-1 overflow-y-auto">
            <div className={`mx-auto w-full px-4 py-6 sm:px-6 sm:py-8 ${checkStart ? 'max-w-[688px]' : 'max-w-[700px]'}`}>
              {run ? (
                <Thread run={run} lang={lang} ctx={ctx} onRetry={() => start(run.input)} />
              ) : (
                <CheckStart lang={lang} onSubmit={start} />
              )}
            </div>
          </div>

          <div className="mx-auto w-full max-w-[760px] px-4 pb-4 sm:px-6 sm:pb-5">
            {!checkStart && (
              <Composer
                mode={mode}
                lang={lang}
                running={running}
                onSubmit={start}
                onStop={stop}
                draft={draft}
                setDraft={setDraft}
                placeholder={
                  run?.result && mode === 'question'
                    ? run.result.trace.outcome === 'answered'
                      ? t.followUp
                      : t.askAnother
                    : undefined
                }
              />
            )}
            <p className="mt-2 text-center text-caption text-fg-muted">
              {t.collection} {t.disclaimer}
            </p>
          </div>
        </main>
      )}

      {panelOpen && hasPanel && (
        <SidePanel
          onClose={drafting ? () => setOpenId(null) : undefined}
          closeLabel={t.closePanel}
          dismiss={() => setPanelOpen(false)}
        >
          {!drafting && (
            <Section
              title={t.progress}
              meta={run ? t.stepsMeta(run.steps.length, run.result ? run.steps.length : run.steps.length + 1) : null}
            >
              {run ? (
                <ProgressSteps steps={run.steps} running={running} kind={run.input.kind} lang={lang} />
              ) : (
                <p className="text-small text-fg-muted">—</p>
              )}
            </Section>
          )}
          <SourceSection
            key={lang}
            sources={sources}
            passageId={openId}
            onSelect={setOpenId}
            lang={lang}
            emptyTitle={run?.result?.trace.outcome === 'refused' ? t.noSourceRefused : undefined}
            emptyNote={running ? t.sourcesSoon : undefined}
          />
        </SidePanel>
      )}
      {lookupOpen && (
        <LookupDialog lang={lang} onOpen={openPassage} onAsk={askAbout} onClose={() => setLookupOpen(false)} />
      )}
    </div>
  )
}

function Thread({
  run,
  lang,
  ctx,
  onRetry,
}: {
  run: Run
  lang: Lang
  ctx: CiteContext | null
  onRetry: () => void
}) {
  const t = COPY[lang]
  const { input, result } = run
  const request = input.kind === 'question' ? input.question : input.kind === 'brief' ? input.brief : input.instruction
  const outcome = result?.trace.outcome
  const articleCount = result ? new Set(result.record.citations.map((c) => `${c.text}|${c.article}`)).size : 0
  const next = runningStep(input.kind, run.steps)
  const status = !result
    ? `${next ? t.stepNames[next] : t.running} · ${t.stepsMeta(run.steps.length, run.steps.length + 1)}`
    : outcome === 'refused'
      ? t.refusedHeader
      : outcome === 'fallback' || outcome === 'error'
        ? t.fallbackHeader
        : t.grounded(articleCount)

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <div className="max-w-[520px] rounded-xl bg-bg-muted px-4 py-3 text-body whitespace-pre-wrap">
          {input.kind === 'document' && (
            <div className="mb-1 flex items-center gap-2 rounded-md bg-bg px-2.5 py-1.5 text-small">
              <FileCheck size={16} strokeWidth={1.6} className="text-fg-icon" />
              <bdi>{input.file.name}</bdi>
            </div>
          )}
          {request && <span dir="auto">{request}</span>}
        </div>
      </div>

      <div>
        <div className="mb-3 flex items-center gap-2 text-small text-fg-muted">
          <Logo size={20} />
          {!result && !run.error && <Spinner />}
          <span>{status}</span>
        </div>
        {run.error && <TaskError error={run.error} lang={lang} onRetry={onRetry} />}
        {!result && !run.error && (
          <div className="space-y-3" aria-hidden>
            {['w-full', 'w-11/12', 'w-2/3'].map((w) => (
              <div key={w} className={`h-3 animate-pulse rounded bg-bg-muted ${w}`} />
            ))}
            <p className="text-caption text-fg-muted">{t.citationsSoon}</p>
          </div>
        )}
        {result && ctx && outcome !== 'answered' && (
          <div className="space-y-2">
            <FindingTag status="refused" label={outcome === 'refused' ? t.refusedHeader : t.fallbackHeader} />
            <p
              className="text-body-lg"
              lang={result.trace.language}
              dir={result.trace.language === 'ar' ? 'rtl' : 'ltr'}
            >
              {result.record.answer}
            </p>
            {outcome === 'refused' && <p className="text-caption text-fg-muted">{t.refusedNoSources}</p>}
          </div>
        )}
        {result && ctx && outcome === 'answered' && (
          <>
            {result.trace.task_kind === 'question' && <AnswerBody result={result} ctx={ctx} />}
            {result.trace.task_kind === 'document' && <FindingsBody result={result} lang={lang} ctx={ctx} />}
          </>
        )}
      </div>
    </div>
  )
}
