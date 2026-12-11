// The app shell (Design.md §7.1): rail · main (header, thread, composer) · side panel.

import { FileCheck, MessageSquare, PanelRight, Pencil, Plus, Search } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { runTask } from './api/client'
import {
  PASSAGE_ID_RE,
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
import { MobileApp } from './components/mobile/MobileApp'
import { FindingTag, Logo, Spinner, Wordmark } from './components/ui'
import { APP_NAME, USE_MOCK } from './config'
import { COPY, type Lang, type Mode } from './i18n'
import { formatRefs, segment, sourceList, type Source } from './lib/citations'
import { finalDetail } from './lib/result'

interface Run {
  input: TaskInput
  steps: TraceStep[]
  result: TaskResult | null
  error: string | null
}

const MODE_ICONS = { question: MessageSquare, document: FileCheck, brief: Pencil }

/** Every text that carries citations, so markers are numbered once, in reading order. */
function citedTexts(result: TaskResult): string[] {
  if (result.trace.task_kind === 'document') {
    const findings = finalDetail<{ findings: Finding[] }>(result)?.findings ?? []
    return findings.map((f) => `(${formatRefs(f.citations, result.trace.language)})`)
  }
  if (result.trace.task_kind === 'brief') {
    const draft = finalDetail<DraftResult>(result)
    return [draft?.document ?? result.record.answer, ...(draft?.notes ?? [])]
  }
  return result.record.answer.split(/\n{2,}/)
}

function useIsMobile() {
  const [mobile, setMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)').matches : false,
  )
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)')
    const onChange = (e: MediaQueryListEvent) => setMobile(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return mobile
}

export default function App() {
  const [lang, setLang] = useState<Lang>('fr')
  const isMobile = useIsMobile()
  const [mode, setMode] = useState<Mode>('question')
  const [run, setRun] = useState<Run | null>(null)
  const [draft, setDraft] = useState('')
  const [panelOpen, setPanelOpen] = useState(true)
  const [openId, setOpenId] = useState<string | null>(null)
  const [lookup, setLookup] = useState('')
  const controller = useRef<AbortController | null>(null)
  const t = COPY[lang]

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
    document.title = APP_NAME
  }, [lang])

  const running = !!run && !run.result && !run.error
  // Empty states (C1-Home, S-FR-CheckEmpty) have no side panel: it opens with a task or a lookup.
  // Drafting shows its steps in the conversation column, so its panel opens only for a source.
  const drafting = mode === 'brief'
  const hasPanel = drafting ? !!openId : !!run || !!openId
  const checkStart = mode === 'document' && !run

  const start = async (input: TaskInput) => {
    controller.current?.abort()
    const abort = new AbortController()
    controller.current = abort
    setOpenId(null)
    setPanelOpen(true)
    setRun({ input, steps: [], result: null, error: null })
    try {
      const result = await runTask(
        input,
        (step) => setRun((r) => (r && r.input === input ? { ...r, steps: [...r.steps, step] } : r)),
        abort.signal,
      )
      setRun((r) => (r && r.input === input ? { ...r, steps: result.trace.steps, result } : r))
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
      setRun((r) => (r && r.input === input ? { ...r, error: (e as Error).message } : r))
    }
  }

  const stop = () => {
    controller.current?.abort() // the API cancels the task when the stream closes
    setRun(null)
  }

  const newTask = () => {
    controller.current?.abort()
    setRun(null)
    setOpenId(null)
    setDraft('')
  }

  const chooseMode = (next: Mode) => {
    if (next !== mode) newTask()
    setMode(next)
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
      }
    : null

  const submitLookup = (event: FormEvent) => {
    event.preventDefault()
    const id = lookup.trim()
    if (!id) return
    setOpenId(id)
    setPanelOpen(true)
  }

  if (isMobile) return <MobileApp lang={lang} setLang={setLang} />

  return (
    <div className="flex h-full">
      {/* Rail */}
      <nav className="flex w-16 shrink-0 flex-col items-center gap-1 border-e border-border bg-bg-subtle py-3">
        <div className="mb-3">
          <Logo />
        </div>
        <button
          type="button"
          onClick={newTask}
          aria-label={t.newTask}
          title={t.newTask}
          className="mb-2 flex size-10 items-center justify-center rounded-md border border-border-strong bg-bg text-fg-icon hover:bg-bg-muted"
        >
          <Plus size={20} strokeWidth={1.6} />
        </button>
        {(Object.keys(MODE_ICONS) as Mode[]).map((key) => {
          const Icon = MODE_ICONS[key]
          return (
            <button
              key={key}
              type="button"
              onClick={() => chooseMode(key)}
              aria-current={mode === key ? 'page' : undefined}
              title={t.modeTitles[key]}
              className={`flex w-14 flex-col items-center gap-0.5 rounded-md py-1.5 text-[11px] ${
                mode === key ? 'bg-bg-active text-fg' : 'text-fg-muted hover:bg-bg-muted'
              }`}
            >
              <Icon size={20} strokeWidth={1.6} className="text-fg-icon" />
              {t.modes[key]}
            </button>
          )
        })}
        <div className="flex-1" />
        <div className="flex flex-col overflow-hidden rounded-md border border-border-strong text-[12px]">
          {(['fr', 'ar'] as Lang[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setLang(key)}
              aria-pressed={lang === key}
              className={`h-8 w-10 ${lang === key ? 'bg-ink text-white' : 'bg-bg text-fg-muted hover:bg-bg-muted'}`}
            >
              {key === 'fr' ? 'FR' : 'ع'}
            </button>
          ))}
        </div>
      </nav>

      {drafting ? (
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
      ) : (
        <main className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-14 shrink-0 items-center gap-3 border-b border-border px-5">
            <h1 className="truncate text-[15px] leading-[22px] font-medium">
              {checkStart ? t.newCheck : t.modeTitles[mode]}
            </h1>
            {USE_MOCK && (
              <span className="rounded-sm bg-bg-muted px-1.5 text-caption text-fg-muted" dir="ltr">
                mock
              </span>
            )}
            <div className="flex-1" />
            <form onSubmit={submitLookup} className="flex items-center gap-1.5 rounded-md border border-border px-2">
              <Search size={15} strokeWidth={1.6} className="text-fg-muted" />
              <input
                value={lookup}
                onChange={(e) => setLookup(e.target.value)}
                placeholder={t.idPlaceholder}
                aria-label={t.idLookup}
                title={t.idLookup}
                dir="ltr"
                className={`h-8 w-[250px] bg-transparent font-mono text-[12px] outline-none ${
                  lookup && !PASSAGE_ID_RE.test(lookup.trim()) ? 'text-fg-muted' : ''
                }`}
              />
            </form>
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
            <div className={`mx-auto w-full px-6 py-8 ${checkStart ? 'max-w-[688px]' : 'max-w-[700px]'}`}>
              {checkStart ? (
                <CheckStart lang={lang} onSubmit={start} />
              ) : !run ? (
                <div className="pt-[10vh]">
                  <div className="mb-6">
                    <Wordmark />
                  </div>
                  <p className="text-display mb-8 tracking-[-0.02em] rtl:tracking-normal">{t.greeting}</p>
                  {mode === 'question' && (
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {t.starters.question.map((text) => (
                        <button
                          key={text}
                          type="button"
                          onClick={() => setDraft(text)}
                          className="rounded-lg border border-border bg-bg px-4 py-3.5 text-start text-[14.5px] hover:bg-bg-subtle"
                        >
                          {text}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <Thread run={run} lang={lang} ctx={ctx} onRetry={() => start(run.input)} />
              )}
            </div>
          </div>

          <div className="mx-auto w-full max-w-[760px] px-6 pb-5">
            {!checkStart && (
              <Composer
                mode={mode}
                lang={lang}
                running={running}
                onSubmit={start}
                onStop={stop}
                draft={draft}
                setDraft={setDraft}
              />
            )}
            <p className="mt-2 text-center text-caption text-fg-muted">
              {t.collection} {t.disclaimer}
            </p>
          </div>
        </main>
      )}

      {panelOpen && hasPanel && (
        <SidePanel onClose={drafting ? () => setOpenId(null) : undefined} closeLabel={t.closePanel}>
          {!drafting && (
            <Section
              title={t.progress}
              meta={run ? t.stepsMeta(run.steps.length, run.result ? run.steps.length : run.steps.length + 1) : null}
            >
              {run ? (
                <ProgressSteps steps={run.steps} running={running} lang={lang} />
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
          />
        </SidePanel>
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
  const status = !result
    ? (run.steps.at(-1) ? t.stepNames[run.steps.at(-1)!.kind] : t.running)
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
          <Logo size={22} />
          {!result && !run.error && <Spinner />}
          <span>{status}</span>
        </div>
        {run.error && (
          <div className="text-body">
            {t.error}{' '}
            <button type="button" onClick={onRetry} className="text-primary underline underline-offset-2">
              {t.retry}
            </button>
            <p className="mt-1 text-caption text-fg-muted">
              <bdi dir="ltr">{run.error}</bdi>
            </p>
          </div>
        )}
        {result && ctx && outcome !== 'answered' && (
          <div className="space-y-2">
            <FindingTag status="refused" label={t.refusedHeader} />
            <p
              className="text-body-lg"
              lang={result.trace.language}
              dir={result.trace.language === 'ar' ? 'rtl' : 'ltr'}
            >
              {result.record.answer}
            </p>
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
