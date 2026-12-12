// The app shell (Design.md §7.1): rail · main (home, header, thread, composer) · side panel.

import { Check, ChevronRight, FileCheck, PanelRight, Search } from 'lucide-react'
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { runTask } from './api/client'
import { type DraftResult, type Finding, type TaskInput, type TaskResult, type TraceStep } from './api/types'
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
import { Splash } from './components/Splash'
import { HistoryDrawer, MobileHeader, MobileNav, Sidebar } from './components/Chrome'
import { CopyButton, FindingTag, Logo, Spinner, UserMessageBubble } from './components/ui'
import { APP_NAME, SCENARIO_TREE } from './config'
import { COPY, type Lang, type Mode } from './i18n'
import { formatRefs, segment, sourceList, type Source } from './lib/citations'
import { finalDetail, orderFindings } from './lib/result'
import {
  chatHistory,
  deleteConversation,
  loadConversations,
  renameConversation,
  saveTree,
  saveTurn,
  turnInput,
  type Conversation,
} from './lib/history'
import { runningStep } from './lib/steps'
import { useIsPhone } from './lib/media'
import { useSidebarOpen } from './lib/sidebar'
import { useTheme } from './lib/theme'
import type { RootData } from './lib/tree'
import { useTreeSession } from './lib/useTree'

// The tree screen brings React Flow: load it only when a tree opens.
const TreeScreen = lazy(() => import('./components/tree/TreeScreen').then((m) => ({ default: m.TreeScreen })))

interface Run {
  id: string
  input: TaskInput
  steps: TraceStep[]
  result: TaskResult | null
  error: Error | null
}

function makeRunId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function makeChatId() {
  return `chat-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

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
  const [runs, setRuns] = useState<Run[]>([])
  const [activeChatId, setActiveChatId] = useState<string | null>(null)
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [panelOpen, setPanelOpen] = useState(panelHasRoom)
  const [openId, setOpenId] = useState<string | null>(null)
  const [lookupOpen, setLookupOpen] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  // A conversation reopened from the history highlights its entry there, not a mode in the navigation.
  const [reopened, setReopened] = useState(false)
  const [history, setHistory] = useState<Conversation[]>(loadConversations)
  const [sidebarOpen, toggleSidebar] = useSidebarOpen()
  const [theme, toggleTheme] = useTheme()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const controller = useRef<AbortController | null>(null)
  const activeChatIdRef = useRef<string | null>(null)
  const threadEndRef = useRef<HTMLDivElement>(null)
  const phone = useIsPhone()
  const t = COPY[lang]
  const session = useTreeSession()
  // Stable, so the tree canvas doesn't lay itself out again on every render of the app.
  const openTreePassage = useCallback((id: string) => {
    setOpenId(id)
    setPanelOpen(true)
  }, [])
  // A tree opens from the home input only with SCENARIO_TREE on, but a saved one always reopens.
  const treeOpen = !!session.tree

  // Save the tree as its history entry once its changes settle (streamed steps come in bursts).
  // Only a change to its nodes counts: reopening it or moving around it doesn't bump its date.
  const savedNodes = useRef<object | null>(null)
  useEffect(() => {
    const tree = session.tree
    if (!tree) return
    activeChatIdRef.current = tree.id
    setActiveChatId(tree.id)
    if (tree.nodes === savedNodes.current) return
    const timer = setTimeout(() => {
      savedNodes.current = tree.nodes
      setHistory((entries) => saveTree(tree, entries))
    }, 400)
    return () => clearTimeout(timer)
  }, [session.tree])

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
    document.title = `${APP_NAME} — ${lang === 'ar' ? 'المساعد القانوني الجزائري' : 'Assistant juridique algérien'}`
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

  const latestRun = runs.length ? runs[runs.length - 1] : null
  const activeRun = (selectedRunId ? runs.find((r) => r.id === selectedRunId) : null) ?? latestRun
  const hasRuns = runs.length > 0
  const running = runs.some((r) => !r.result && !r.error)
  // Empty states (C1-Home, S-FR-CheckEmpty) have no side panel: it opens with a task or a lookup.
  // Drafting shows its steps in the conversation column, so its panel opens only for a source.
  const drafting = mode === 'brief'
  // Drafts and trees show their progress in place: their panel holds only an opened source.
  const sourceOnly = drafting || treeOpen
  const hasPanel = !showHistory && (sourceOnly ? !!openId : hasRuns || !!openId)
  const checkStart = mode === 'document' && !hasRuns
  const home = mode === 'question' && !hasRuns
  const navMode = reopened ? null : mode

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [runs.length])

  const start = async (input: TaskInput, replaceRunId?: string) => {
    controller.current?.abort()
    const abort = new AbortController()
    controller.current = abort
    const runId = replaceRunId ?? makeRunId()
    // The turns before this one in the same chat (a retry keeps only those before it).
    const cut = replaceRunId ? runs.findIndex((r) => r.id === replaceRunId) : -1
    const context = chatHistory(cut >= 0 ? runs.slice(0, cut) : runs)
    const chatId = activeChatIdRef.current ?? makeChatId()
    activeChatIdRef.current = chatId
    setActiveChatId(chatId)
    const nextRun: Run = { id: runId, input, steps: [], result: null, error: null }
    setOpenId(null)
    setPanelOpen(panelHasRoom())
    setSelectedRunId(runId)
    if (!hasRuns) setMode(input.kind)
    setRuns((prev) =>
      replaceRunId ? prev.map((r) => (r.id === replaceRunId ? nextRun : r)) : [...prev, nextRun],
    )
    try {
      const result = await runTask(
        input,
        (step) =>
          setRuns((prev) => prev.map((r) => (r.id === runId ? { ...r, steps: [...r.steps, step] } : r))),
        abort.signal,
        context,
      )
      setRuns((prev) =>
        prev.map((r) => (r.id === runId ? { ...r, steps: result.trace.steps, result } : r)),
      )
      setHistory((entries) => saveTurn(chatId, runId, input, result, entries).conversations)
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
      setRuns((prev) => prev.map((r) => (r.id === runId ? { ...r, error: e as Error } : r)))
    }
  }

  /** With SCENARIO_TREE on, the home input starts a scenario tree instead of a chat turn. */
  const startTree = (input: TaskInput) => {
    controller.current?.abort()
    setShowHistory(false)
    setOpenId(null)
    setReopened(false)
    setMode(input.kind)
    const root: RootData =
      input.kind === 'question'
        ? { task: 'question', text: input.question }
        : input.kind === 'brief'
          ? { task: 'brief', text: input.brief, instruction: input.instruction }
          : { task: 'document', text: input.file.name, instruction: input.instruction }
    session.start(root, input.kind === 'document' ? input.file : undefined)
  }

  const submit = SCENARIO_TREE ? startTree : start

  const stop = () => {
    controller.current?.abort() // the API cancels the task when the stream closes
    setRuns((prev) => {
      const remaining = prev.filter((r) => r.result || r.error)
      if (remaining.length === 0) {
        activeChatIdRef.current = null
        setActiveChatId(null)
      }
      return remaining
    })
  }

  // "+" always lands on the empty home screen, whatever mode or task was open.
  const newTask = () => {
    setShowHistory(false)
    controller.current?.abort()
    session.reset()
    activeChatIdRef.current = null
    setActiveChatId(null)
    setRuns([])
    setSelectedRunId(null)
    setOpenId(null)
    setDraft('')
    setMode('question')
    setReopened(false)
  }

  const toggleLang = () => setLang(lang === 'fr' ? 'ar' : 'fr')

  // A mode in the navigation always starts a fresh task in it; the last one stays in the history.
  const chooseMode = (next: Mode) => {
    newTask()
    setMode(next)
  }

  const openHistory = () => {
    controller.current?.abort()
    setOpenId(null)
    setShowHistory(true)
  }

  /** Shows a stored conversation with all its turns and sources. */
  const reopen = (conv: Conversation) => {
    controller.current?.abort()
    if (conv.tree) {
      setShowHistory(false)
      setMode(conv.kind)
      setReopened(true)
      setOpenId(null)
      setRuns([])
      setSelectedRunId(null)
      savedNodes.current = conv.tree.nodes
      session.load(conv.tree)
      return
    }
    session.reset()
    setShowHistory(false)
    setMode(conv.kind)
    setReopened(true)
    setOpenId(null)
    setPanelOpen(panelHasRoom())
    activeChatIdRef.current = conv.id
    setActiveChatId(conv.id)
    const restored: Run[] = conv.turns.map((turn) => ({
      id: turn.id,
      input: turnInput(turn),
      steps: turn.result.trace.steps,
      result: turn.result,
      error: null,
    }))
    setSelectedRunId(restored[restored.length - 1]?.id ?? null)
    setRuns(restored)
  }

  const handleRename = (chatId: string, title: string) => {
    setHistory((entries) => renameConversation(chatId, title, entries))
  }

  const handleDelete = (chatId: string) => {
    setHistory((entries) => deleteConversation(chatId, entries))
    if (activeChatIdRef.current === chatId) newTask()
  }

  // Number the sources once per result, in reading order, for the markers and the pager.
  const citeDataByRun = useMemo(() => {
    const map = new Map<string, { numbering: Map<string, number>; sources: Source[] }>()
    for (const r of runs) {
      const numbering = new Map<string, number>()
      if (!r.result) {
        map.set(r.id, { numbering, sources: [] })
        continue
      }
      const { citations, passages } = r.result.record
      for (const text of citedTexts(r.result)) segment(text, citations, passages, numbering)
      map.set(r.id, { numbering, sources: sourceList(numbering, citations, passages) })
    }
    return map
  }, [runs])

  const openSourceForRun = (runId: string, source: Source) => {
    if (!source.passageId) return
    setSelectedRunId(runId)
    setOpenId(source.passageId)
    setPanelOpen(true)
  }

  const getCtx = (r: Run): CiteContext | null => {
    if (!r.result) return null
    const data = citeDataByRun.get(r.id)
    return {
      citations: r.result.record.citations,
      passages: r.result.record.passages,
      numbering: data?.numbering ?? new Map<string, number>(),
      activeId: openId,
      onOpen: (source) => openSourceForRun(r.id, source),
      label: t.source,
      language: r.result.trace.language,
    }
  }

  const activeSources = activeRun ? (citeDataByRun.get(activeRun.id)?.sources ?? []) : []
  const activeRunning = !!activeRun && !activeRun.result && !activeRun.error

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

  const screenKey = showHistory ? 'history' : treeOpen ? 'tree' : `${mode}-${hasRuns ? 'task' : 'start'}`

  const closeDrawer = useCallback(() => setDrawerOpen(false), [])

  const phoneTitle = showHistory ? t.history : home ? '' : checkStart ? t.newCheck : t.modeTitles[mode]

  return (
    <div className="flex h-full flex-col overflow-hidden bg-bg text-fg md:flex-row">
      <MobileHeader
        lang={lang}
        theme={theme}
        title={phoneTitle}
        onOpenMenu={() => setDrawerOpen(true)}
        onToggleLang={toggleLang}
        onToggleTheme={toggleTheme}
      />
      <Sidebar
        lang={lang}
        theme={theme}
        open={sidebarOpen}
        onToggleOpen={toggleSidebar}
        mode={navMode}
        showHistory={showHistory}
        history={history}
        activeChatId={activeChatId}
        onChooseMode={chooseMode}
        onNewTask={newTask}
        onOpenHistory={openHistory}
        onOpenEntry={reopen}
        onRenameEntry={handleRename}
        onDeleteEntry={handleDelete}
        onToggleLang={toggleLang}
        onToggleTheme={toggleTheme}
      />

      <div className="flex min-h-0 min-w-0 flex-1">
        {/* Each screen settles in once when it changes; updates within a screen do not replay it */}
        <div key={screenKey} className="flex min-h-0 min-w-0 flex-1 animate-[enter_260ms_var(--ease-atelier)]">
          {showHistory ? (
            <HistoryPage
              entries={history}
              lang={lang}
              onOpen={reopen}
              onRename={handleRename}
              onDelete={handleDelete}
              onOpenPassage={openPassage}
              onNewTask={newTask}
            />
          ) : treeOpen && session.tree ? (
            <Suspense fallback={<div className="bg-grid flex-1" />}>
              <TreeScreen
                session={{ ...session, tree: session.tree }}
                lang={lang}
                openPassageId={openId}
                onOpenPassage={openTreePassage}
                onOpenLookup={() => setLookupOpen(true)}
              />
            </Suspense>
          ) : drafting ? (
            <DraftWorkspace
              runs={runs}
              lang={lang}
              getCtx={getCtx}
              running={running}
              draft={draft}
              setDraft={setDraft}
              onSubmit={submit}
              onStop={stop}
              onRetry={(r) => start(r.input, r.id)}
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
              onSubmit={submit}
              onChooseMode={chooseMode}
              onToggleLang={toggleLang}
              onOpenLookup={() => setLookupOpen(true)}
            />
          ) : (
            <main className="bg-grid flex min-w-0 flex-1 flex-col">
              <header className="hidden h-14 shrink-0 items-center gap-3 border-b border-border bg-bg/85 px-5 backdrop-blur-sm md:flex">
                <h1 className="truncate text-[15px] leading-[22px] font-medium">
                  {checkStart ? t.newCheck : t.modeTitles[mode]}
                </h1>
                <div className="flex-1" />
                <button
                  type="button"
                  onClick={() => setLookupOpen(true)}
                  aria-label={t.idLookup}
                  title={`${t.idLookup} (⌘K)`}
                  className="flex size-9 items-center justify-center rounded-[10px] text-fg-icon transition-colors duration-150 hover:bg-bg-muted hover:text-fg"
                >
                  <Search size={18} strokeWidth={1.6} />
                </button>
                {hasPanel && (
                  <button
                    type="button"
                    onClick={() => setPanelOpen(!panelOpen)}
                    aria-label={panelOpen ? t.closePanel : t.openPanel}
                    aria-pressed={panelOpen}
                    className={`flex size-9 items-center justify-center rounded-[10px] transition-colors duration-150 ${
                      panelOpen
                        ? 'bg-primary-tint text-primary'
                        : 'text-fg-icon hover:bg-bg-muted hover:text-fg'
                    }`}
                  >
                    <PanelRight size={18} strokeWidth={1.6} className="rtl:-scale-x-100" />
                  </button>
                )}
              </header>

              <div className="flex-1 overflow-y-auto">
                <div
                  className={`mx-auto w-full px-4 py-5 md:px-6 md:py-7 ${checkStart ? 'max-w-[688px]' : 'max-w-[720px]'}`}
                >
                  {hasRuns ? (
                    <div className="space-y-8">
                      {runs.map((r) => {
                        const runSources = citeDataByRun.get(r.id)?.sources ?? []
                        return (
                          <Thread
                            key={r.id}
                            run={r}
                            lang={lang}
                            ctx={getCtx(r)}
                            sourceCount={runSources.length}
                            onRetry={() => start(r.input, r.id)}
                            onOpenSheet={() => {
                              setSelectedRunId(r.id)
                              if (runSources[0]) openSourceForRun(r.id, runSources[0])
                              else setPanelOpen(true)
                            }}
                          />
                        )
                      })}
                      <div ref={threadEndRef} />
                    </div>
                  ) : (
                    <CheckStart lang={lang} onSubmit={submit} />
                  )}
                </div>
              </div>

              <div className="mx-auto w-full max-w-[760px] px-3 pt-2 pb-3 md:px-6 md:pt-0 md:pb-5">
                {!checkStart && (
                  <Composer
                    mode={mode}
                    lang={lang}
                    running={running}
                    onSubmit={submit}
                    onStop={stop}
                    draft={draft}
                    setDraft={setDraft}
                    allowTextOnly={hasRuns}
                    placeholder={
                      latestRun?.result
                        ? latestRun.result.trace.outcome === 'answered'
                          ? t.followUp
                          : t.askAnother
                        : undefined
                    }
                  />
                )}
                <p className="mt-2 hidden text-center text-caption text-fg-muted md:block">
                  {t.collection} {t.disclaimer}
                </p>
              </div>
            </main>
          )}
        </div>

        {panelOpen && hasPanel && (
          <SidePanel
            onClose={sourceOnly ? () => setOpenId(null) : undefined}
            closeLabel={t.closePanel}
            dismiss={() => setPanelOpen(false)}
            sheet={
              phone
                ? {
                    title: sourceOnly || !activeRun ? t.source : t.sheetTitle,
                    onClose: () => (sourceOnly || !activeRun ? setOpenId(null) : setPanelOpen(false)),
                  }
                : undefined
            }
          >
            {!sourceOnly && (
              <Section
                title={t.progress}
                meta={
                  activeRun
                    ? t.stepsMeta(activeRun.steps.length, activeRun.result ? activeRun.steps.length : activeRun.steps.length + 1)
                    : null
                }
              >
                {activeRun ? (
                  <ProgressSteps steps={activeRun.steps} running={activeRunning} kind={activeRun.input.kind} lang={lang} />
                ) : (
                  <p className="text-small text-fg-muted">—</p>
                )}
              </Section>
            )}
            <SourceSection
              key={lang}
              sources={activeSources}
              passageId={openId}
              onSelect={setOpenId}
              lang={lang}
              emptyTitle={activeRun?.result?.trace.outcome === 'refused' ? t.noSourceRefused : undefined}
              emptyNote={activeRunning ? t.sourcesSoon : undefined}
              sourceLanguage={activeRun?.result?.trace.language}
            />
          </SidePanel>
        )}
      </div>
      <MobileNav lang={lang} mode={navMode} showHistory={showHistory} onChooseMode={chooseMode} />
      {drawerOpen && (
        <HistoryDrawer
          lang={lang}
          theme={theme}
          mode={navMode}
          showHistory={showHistory}
          history={history}
          activeChatId={activeChatId}
          onChooseMode={chooseMode}
          onOpenEntry={reopen}
          onRenameEntry={handleRename}
          onDeleteEntry={handleDelete}
          onOpenHistory={openHistory}
          onOpenPassage={openPassage}
          onNewTask={newTask}
          onToggleTheme={toggleTheme}
          onClose={closeDrawer}
        />
      )}
      <Splash theme={theme} />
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
  sourceCount,
  onRetry,
  onOpenSheet,
}: {
  run: Run
  lang: Lang
  ctx: CiteContext | null
  sourceCount: number
  onRetry: () => void
  onOpenSheet: () => void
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
        <UserMessageBubble
          copyText={request}
          copyLabel={t.copyMessage}
          copiedLabel={t.copied}
          className="max-w-[min(520px,88%)]"
        >
          {input.kind === 'document' && (
            <div className="mb-1.5 flex items-center gap-2 rounded-md border border-border bg-bg-subtle px-2.5 py-1.5 text-small">
              <FileCheck size={16} strokeWidth={1.6} className="shrink-0 text-primary" />
              <bdi className="truncate">{input.file.name}</bdi>
            </div>
          )}
          {request && <span dir="auto">{request}</span>}
        </UserMessageBubble>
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
        {result && result.record.answer && (
          <div className="mt-3 flex items-center">
            <CopyButton text={result.record.answer} label={t.copy} copiedLabel={t.copied} />
          </div>
        )}
        {/* Phones keep sources and steps in a sheet (M-FR-Answer) */}
        {result && (
          <button
            type="button"
            onClick={onOpenSheet}
            className="mt-5 flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border border-border bg-bg-elevated px-3.5 text-start text-[14px] font-medium shadow-card transition-colors active:bg-bg-muted md:hidden"
          >
            <span className="flex items-center gap-2">
              {t.sourcesSummary(sourceCount, run.steps.length)}
              <Check size={15} strokeWidth={2} className="text-primary" aria-hidden />
            </span>
            <ChevronRight size={16} strokeWidth={1.6} className="text-fg-muted rtl:-scale-x-100" aria-hidden />
          </button>
        )}
      </div>
    </div>
  )
}
