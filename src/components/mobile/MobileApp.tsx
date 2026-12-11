// Mobile shell for < 768px (Design.md §7.3 & §16).
// Reuses the shared API client, citation engine, and result views without forking them.

import {
  ArrowUp,
  Check,
  ChevronRight,
  Copy,
  FileCheck,
  FileText,
  MessageSquare,
  Pencil,
  Plus,
  Square,
  Upload,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { runTask } from '../../api/client'
import {
  PASSAGE_ID_RE,
  type DraftResult,
  type Finding,
  type TaskInput,
  type TaskResult,
  type TraceStep,
} from '../../api/types'
import { APP_NAME } from '../../config'
import { COPY, type Lang, type Mode } from '../../i18n'
import { formatRefs, segment, sourceList, type Source } from '../../lib/citations'
import { finalDetail } from '../../lib/result'
import { CitedMarkdown, CitedText, type CiteContext } from '../CitedText'
import { AnswerBody, FindingsBody } from '../Results'
import { FindingTag, Logo, Spinner } from '../ui'
import { EvidenceSheet, type SheetMode } from './EvidenceSheet'
import { MOBILE_COPY } from './copy'

interface MobileRun {
  input: TaskInput
  steps: TraceStep[]
  result: TaskResult | null
  error: string | null
}

const MODE_ICONS = { question: MessageSquare, document: FileCheck, brief: Pencil }
const MAX_BYTES = 20 * 1024 * 1024
const ACCEPT = '.pdf,.doc,.docx,.txt,.md'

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

export function MobileApp({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) {
  const [mode, setMode] = useState<Mode>('question')
  const [run, setRun] = useState<MobileRun | null>(null)
  const [draft, setDraft] = useState('')
  const [sheet, setSheet] = useState<SheetMode>(null)
  const [openId, setOpenId] = useState<string | null>(null)
  const [draftTab, setDraftTab] = useState<'conversation' | 'draft'>('conversation')
  const [copied, setCopied] = useState(false)
  const controller = useRef<AbortController | null>(null)
  const t = COPY[lang]
  const m = MOBILE_COPY[lang]

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
    document.title = APP_NAME
  }, [lang])

  const running = !!run && !run.result && !run.error

  const start = async (input: TaskInput) => {
    controller.current?.abort()
    const abort = new AbortController()
    controller.current = abort
    setOpenId(null)
    setSheet(null)
    setDraftTab('conversation')
    setRun({ input, steps: [], result: null, error: null })
    try {
      const result = await runTask(
        input,
        (step) => setRun((r) => (r && r.input === input ? { ...r, steps: [...r.steps, step] } : r)),
        abort.signal,
      )
      setRun((r) => (r && r.input === input ? { ...r, steps: result.trace.steps, result } : r))
      if (result.trace.task_kind === 'brief' && result.trace.outcome === 'answered') {
        setDraftTab('draft')
      }
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
      setRun((r) => (r && r.input === input ? { ...r, error: (e as Error).message } : r))
    }
  }

  const stop = () => {
    controller.current?.abort()
    setRun(null)
  }

  const newTask = () => {
    controller.current?.abort()
    setRun(null)
    setOpenId(null)
    setSheet(null)
    setDraft('')
    setDraftTab('conversation')
  }

  const chooseMode = (next: Mode) => {
    if (next !== mode) newTask()
    setMode(next)
  }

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
    setSheet('source')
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

  const submitComposer = (event: FormEvent) => {
    event.preventDefault()
    const text = draft.trim()
    if (running || !text) return
    if (PASSAGE_ID_RE.test(text)) {
      setOpenId(text)
      setSheet('source')
      setDraft('')
      return
    }
    setDraft('')
    if (mode === 'brief') void start({ kind: 'brief', brief: text })
    else void start({ kind: 'question', question: text })
  }

  const lastStep = run?.steps.at(-1)
  const progressPct = !run ? 0 : run.result ? 100 : Math.min(90, Math.max(18, run.steps.length * 22))
  const progressLabel = !run
    ? ''
    : run.result
      ? m.stepsDone(run.steps.length)
      : m.stepLine(
          run.steps.length + 1,
          Math.max(run.steps.length + 1, mode === 'question' ? 3 : 5),
          lastStep ? (t.stepNames[lastStep.kind] ?? lastStep.kind) : t.running,
        )

  const draftData = run?.result?.trace.task_kind === 'brief' ? finalDetail<DraftResult>(run.result) : null
  const draftDoc = draftData?.document ?? run?.result?.record.answer ?? ''

  const copyDraft = async () => {
    await navigator.clipboard.writeText(draftDoc)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const showComposer = mode !== 'document'

  return (
    <div className="flex h-[100dvh] flex-col bg-bg">
      {/* Header: 52px */}
      <header className="flex h-[52px] shrink-0 items-center gap-2 border-b border-border bg-bg px-3">
        <Logo size={28} />
        <h1 className="min-w-0 flex-1 truncate text-[15px] leading-5 font-medium">{t.modeTitles[mode]}</h1>
        {run && (
          <button
            type="button"
            onClick={newTask}
            aria-label={t.newTask}
            className="flex size-11 shrink-0 items-center justify-center rounded-md text-fg-icon hover:bg-bg-muted"
          >
            <Plus size={20} strokeWidth={1.6} />
          </button>
        )}
        <div className="flex shrink-0 overflow-hidden rounded-md border border-border-strong text-[12px]">
          {(['fr', 'ar'] as Lang[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setLang(key)}
              aria-pressed={lang === key}
              className={`h-[30px] w-9 font-medium ${
                lang === key ? 'bg-ink text-white' : 'bg-bg text-fg-muted'
              }`}
            >
              {key === 'fr' ? 'FR' : 'ع'}
            </button>
          ))}
        </div>
      </header>

      {/* Progress line (2px track + tappable caption) */}
      {run && (
        <button
          type="button"
          onClick={() => setSheet('progress')}
          className="shrink-0 border-b border-border bg-bg-subtle text-start"
        >
          <div className="h-[2px] w-full bg-border">
            <div
              className="h-full bg-primary transition-all duration-[220ms]"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="flex items-center justify-between px-4 py-1.5 text-caption text-fg-muted">
            <span className="flex min-w-0 items-center gap-2 truncate">
              {running ? <Spinner size={10} /> : <Check size={12} strokeWidth={2} className="shrink-0 text-primary" />}
              <span className="truncate">{progressLabel}</span>
            </span>
            <ChevronRight size={14} strokeWidth={1.6} className="shrink-0 rtl:-scale-x-100" />
          </div>
        </button>
      )}

      {/* Draft mode segmented switch when a draft run exists */}
      {mode === 'brief' && run && (
        <div className="shrink-0 border-b border-border bg-bg px-4 py-2">
          <div className="flex rounded-md bg-bg-segment p-[3px]" role="tablist">
            {(['conversation', 'draft'] as const).map((key) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={draftTab === key}
                onClick={() => setDraftTab(key)}
                className={`h-9 flex-1 rounded-[8px] text-small font-medium ${
                  draftTab === key ? 'bg-bg text-fg ring-1 ring-border' : 'text-fg-muted'
                }`}
              >
                {key === 'conversation' ? m.conversationTab : m.draftTab}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main scrollable content */}
      <main className="mobile-thread flex-1 overflow-y-auto px-4 py-4">
        {!run && mode === 'document' ? (
          <MobileCheckUpload lang={lang} onSubmit={start} />
        ) : !run ? (
          <div className="pt-4">
            <p className="text-display mb-6 tracking-[-0.02em] rtl:tracking-normal">{t.greeting}</p>
            <div className="flex flex-col gap-2.5">
              {t.starters[mode === 'brief' ? 'brief' : 'question'].map((text) => (
                <button
                  key={text}
                  type="button"
                  onClick={() => setDraft(text)}
                  className="min-h-[48px] rounded-lg border border-border bg-bg px-4 py-3 text-start text-[14.5px] active:bg-bg-subtle"
                >
                  {text}
                </button>
              ))}
            </div>
            <p className="mt-6 text-caption text-fg-muted">
              {t.collection} {t.disclaimer}
            </p>
          </div>
        ) : mode === 'brief' && draftTab === 'draft' && run.result?.trace.outcome === 'answered' && ctx ? (
          <div className="space-y-4 pb-2">
            <article
              lang={run.result.trace.language}
              dir={run.result.trace.language === 'ar' ? 'rtl' : 'ltr'}
              className="law-body rounded-lg border border-border bg-bg px-4 py-5"
            >
              <CitedMarkdown text={draftDoc} ctx={ctx} />
            </article>
            {sources.length > 0 && (
              <EvidenceRow
                label={m.sourcesAndSteps(sources.length, run.steps.length)}
                onClick={() => {
                  setOpenId(sources[0].passageId)
                  setSheet('source')
                }}
              />
            )}
          </div>
        ) : (
          <MobileThread
            run={run}
            lang={lang}
            ctx={ctx}
            sources={sources}
            onRetry={() => void start(run.input)}
            onOpenEvidence={() => {
              if (sources[0]?.passageId) {
                setOpenId(sources[0].passageId)
                setSheet('source')
              } else {
                setSheet('progress')
              }
            }}
          />
        )}
      </main>

      {/* Pinned full-width Copy button on Draft tab */}
      {mode === 'brief' && draftTab === 'draft' && run?.result?.trace.outcome === 'answered' && (
        <div className="shrink-0 border-t border-border bg-bg px-4 py-2.5">
          <button
            type="button"
            onClick={copyDraft}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-md bg-ink px-4 text-[14.5px] font-medium text-white hover:bg-ink-hover"
          >
            <Copy size={16} strokeWidth={1.6} />
            {copied ? t.copied : t.copyText}
          </button>
        </div>
      )}

      {/* Pinned single-line Composer (44px controls) */}
      {showComposer && !(mode === 'brief' && draftTab === 'draft' && run?.result?.trace.outcome === 'answered') && (
        <form onSubmit={submitComposer} className="shrink-0 border-t border-border bg-bg px-3 py-2">
          <div className="flex items-center gap-2 rounded-2xl border border-border bg-bg-subtle ps-3.5 pe-1.5 py-1 focus-within:border-border-strong">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              dir={draft ? 'auto' : undefined}
              placeholder={t.placeholder[mode]}
              aria-label={t.placeholder[mode]}
              className="h-11 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-fg-muted"
            />
            {running ? (
              <button
                type="button"
                onClick={stop}
                aria-label={t.stop}
                className="flex h-11 shrink-0 items-center gap-1.5 rounded-md border border-border-strong bg-bg px-3 text-small"
              >
                <Square size={12} strokeWidth={2} fill="currentColor" />
                {t.stop}
              </button>
            ) : (
              <button
                type="submit"
                disabled={!draft.trim()}
                aria-label={t.send}
                className="flex size-11 shrink-0 items-center justify-center rounded-md bg-primary text-white disabled:bg-bg-muted disabled:text-fg-muted"
              >
                <ArrowUp size={20} strokeWidth={1.8} />
              </button>
            )}
          </div>
        </form>
      )}

      {/* Bottom Tab Bar: 64px */}
      <nav
        aria-label="Modes"
        className="grid h-16 shrink-0 grid-cols-3 border-t border-border bg-bg-subtle"
      >
        {(Object.keys(MODE_ICONS) as Mode[]).map((key) => {
          const Icon = MODE_ICONS[key]
          const active = mode === key
          return (
            <button
              key={key}
              type="button"
              onClick={() => chooseMode(key)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 text-[12px] ${
                active ? 'font-semibold text-primary' : 'text-fg-muted'
              }`}
            >
              <Icon size={22} strokeWidth={1.6} />
              <span>{t.modes[key]}</span>
            </button>
          )
        })}
      </nav>

      {/* Bottom Sheet for Sources & Progression */}
      <EvidenceSheet
        key={lang}
        mode={sheet}
        onClose={() => setSheet(null)}
        lang={lang}
        sources={sources}
        passageId={openId}
        onSelect={setOpenId}
        steps={run?.steps ?? []}
        running={running}
      />
    </div>
  )
}

function EvidenceRow({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-12 w-full items-center justify-between rounded-lg border border-border bg-bg-subtle px-4 text-small font-medium text-fg"
    >
      <span className="flex items-center gap-2">
        <span>{label}</span>
        <Check size={14} strokeWidth={2} className="text-primary" />
      </span>
      <ChevronRight size={16} strokeWidth={1.6} className="text-fg-muted rtl:-scale-x-100" />
    </button>
  )
}

function MobileThread({
  run,
  lang,
  ctx,
  sources,
  onRetry,
  onOpenEvidence,
}: {
  run: MobileRun
  lang: Lang
  ctx: CiteContext | null
  sources: Source[]
  onRetry: () => void
  onOpenEvidence: () => void
}) {
  const t = COPY[lang]
  const m = MOBILE_COPY[lang]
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
  const draftData = result?.trace.task_kind === 'brief' ? finalDetail<DraftResult>(result) : null

  return (
    <div className="space-y-5 pb-2">
      {/* User bubble */}
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-xl bg-bg-muted px-3.5 py-2.5 text-body whitespace-pre-wrap">
          {input.kind === 'document' && (
            <div className="mb-1 flex items-center gap-2 rounded-md bg-bg px-2.5 py-1.5 text-small">
              <FileCheck size={16} strokeWidth={1.6} className="shrink-0 text-fg-icon" />
              <bdi className="truncate">{input.file.name}</bdi>
            </div>
          )}
          {request && <span dir="auto">{request}</span>}
        </div>
      </div>

      {/* Assistant message */}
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
          <div className="space-y-4">
            {result.trace.task_kind === 'question' && <AnswerBody result={result} ctx={ctx} />}
            {result.trace.task_kind === 'document' && <FindingsBody result={result} lang={lang} ctx={ctx} />}
            {result.trace.task_kind === 'brief' && draftData && (
              <div
                className="space-y-4"
                lang={result.trace.language}
                dir={result.trace.language === 'ar' ? 'rtl' : 'ltr'}
              >
                {draftData.notes.length > 0 && (
                  <section>
                    <h3 className="mb-1.5 text-[14px] font-semibold" lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
                      {t.notes}
                    </h3>
                    <ul className="list-disc space-y-1.5 ps-5 text-body">
                      {draftData.notes.map((note, i) => (
                        <li key={i}>
                          <CitedText text={note} ctx={ctx} />
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
                {draftData.missing.length > 0 && (
                  <section>
                    <h3 className="mb-1.5 text-[14px] font-semibold" lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
                      {t.missingFacts}
                    </h3>
                    <ul className="list-disc space-y-1 ps-5 text-body">
                      {draftData.missing.map((fact, i) => (
                        <li key={i}>{fact}</li>
                      ))}
                    </ul>
                  </section>
                )}
              </div>
            )}

            {sources.length > 0 && (
              <EvidenceRow
                label={m.sourcesAndSteps(sources.length, run.steps.length)}
                onClick={onOpenEvidence}
              />
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function MobileCheckUpload({ lang, onSubmit }: { lang: Lang; onSubmit: (input: TaskInput) => void }) {
  const t = COPY[lang]
  const m = MOBILE_COPY[lang]
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [instruction, setInstruction] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const choose = (picked: File | undefined) => {
    if (!picked) return
    const ext = picked.name.slice(picked.name.lastIndexOf('.')).toLowerCase()
    if (!ACCEPT.split(',').includes(ext)) return setFileError(t.badFormat)
    if (picked.size > MAX_BYTES) return setFileError(t.tooLarge)
    setFileError(null)
    setFile(picked)
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!file) return
    onSubmit({ kind: 'document', file, instruction: instruction.trim() || undefined })
  }

  return (
    <form onSubmit={submit} className="flex min-h-full flex-col gap-4 pt-2">
      {file ? (
        <div className="flex items-center gap-3 rounded-2xl border border-border bg-bg-subtle px-4 py-3.5">
          <FileText size={20} strokeWidth={1.6} className="shrink-0 text-primary" />
          <div className="min-w-0 flex-1">
            <bdi className="block truncate text-[15px] font-medium">{file.name}</bdi>
            <span className="text-caption text-fg-muted">{t.fileSize(Math.ceil(file.size / 1024))}</span>
          </div>
          <button
            type="button"
            aria-label={t.removeFile}
            onClick={() => setFile(null)}
            className="flex size-11 shrink-0 items-center justify-center rounded-md text-fg-muted hover:bg-bg-muted"
          >
            <X size={18} strokeWidth={1.6} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex flex-col items-center gap-2 rounded-2xl border-[1.5px] border-dashed border-border-strong bg-bg-subtle px-5 py-9 text-center"
        >
          <span className="flex size-11 items-center justify-center rounded-lg border border-border bg-bg text-primary">
            <Upload size={20} strokeWidth={1.6} />
          </span>
          <span className="text-[15px] font-medium">{t.chooseFile}</span>
          <span className="text-caption text-fg-muted">{m.uploadTap}</span>
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        onChange={(e) => {
          choose(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      {fileError && (
        <p role="alert" className="text-small text-fg">
          {fileError}
        </p>
      )}

      <textarea
        rows={3}
        value={instruction}
        onChange={(e) => setInstruction(e.target.value)}
        dir={instruction ? 'auto' : undefined}
        placeholder={t.placeholder.document}
        aria-label={t.placeholder.document}
        className="resize-none rounded-md border border-border bg-bg px-3.5 py-2.5 text-[15px] outline-none placeholder:text-fg-muted focus:border-border-strong"
      />

      <p className="text-caption text-fg-muted">{m.fictionalOnly}</p>

      <div className="mt-auto pt-2">
        <button
          type="submit"
          disabled={!file}
          className="h-12 w-full rounded-md bg-ink text-[15px] font-medium text-white hover:bg-ink-hover disabled:bg-bg-muted disabled:text-fg-muted"
        >
          {m.startCheck}
        </button>
      </div>
    </form>
  )
}
