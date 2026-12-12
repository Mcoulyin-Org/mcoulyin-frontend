// Drafting from a brief (C1-Draft, S-FR-DraftEmpty): the conversation in a 460px column, the draft
// in an editor pane beside it with its properties, and "Brouillon / Obligations" tabs.

import { Copy, Download, FileText } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { DraftResult, Language, TaskInput, TaskResult, TraceStep } from '../api/types'
import { COPY, type Lang } from '../i18n'
import { draftObligations, finalDetail, type Obligation } from '../lib/result'
import { downloadDraftPdf } from '../lib/pdf'
import { fillPlaceholders } from '../lib/tree'
import { CitedMarkdown, CitedText, type CiteContext } from './CitedText'
import { Composer } from './Composer'
import { ProgressSteps } from './SidePanel'
import { TaskError } from './TaskError'
import { CopyButton, FindingTag, Logo, PlaceholderToken, Spinner, UserMessageBubble } from './ui'

export interface DraftRun {
  id: string
  input: TaskInput
  steps: TraceStep[]
  result: TaskResult | null
  error: Error | null
}

export function DraftWorkspace({
  runs,
  lang,
  getCtx,
  running,
  draft,
  setDraft,
  onSubmit,
  onStop,
  onRetry,
  onOpenPassage,
}: {
  runs: DraftRun[]
  lang: Lang
  getCtx: (run: DraftRun) => CiteContext | null
  running: boolean
  draft: string
  setDraft: (text: string) => void
  onSubmit: (input: TaskInput) => void
  onStop: () => void
  onRetry: (run: DraftRun) => void
  onOpenPassage: (id: string) => void
}) {
  const t = COPY[lang]
  const latestRun = runs.length ? runs[runs.length - 1] : null
  const answeredRun = [...runs].reverse().find((r) => r.result?.trace.outcome === 'answered') ?? null
  const result = latestRun?.result ?? null
  const answered = answeredRun?.result ?? null
  const answeredCtx = answeredRun ? getCtx(answeredRun) : null
  const endRef = useRef<HTMLDivElement>(null)
  // Phones show one pane at a time (M-FR-Draft): the draft once it exists, unless the user picks.
  const [chosen, setChosen] = useState<{ result: TaskResult | null; pane: 'conversation' | 'draft' } | null>(null)
  const pane = chosen && chosen.result === result ? chosen.pane : answered ? 'draft' : 'conversation'

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [runs.length])

  return (
    <div className="flex min-w-0 flex-1 flex-col lg:flex-row">
      {runs.length > 0 && (
        <div role="tablist" className="mx-4 mt-3 grid shrink-0 grid-cols-2 rounded-[11px] border border-border bg-bg-segment p-[3px] lg:hidden">
          {(['conversation', 'draft'] as const).map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={pane === key}
              onClick={() => setChosen({ result, pane: key })}
              className={`h-9 rounded-[8px] text-[13.5px] font-medium transition-colors duration-150 ${
                pane === key ? 'bg-bg-elevated text-fg shadow-xs ring-1 ring-border' : 'text-fg-muted hover:text-fg'
              }`}
            >
              {key === 'conversation' ? t.conversationTab : t.draftPane}
            </button>
          ))}
        </div>
      )}
      {/* Conversation */}
      <section
        aria-label={t.modeTitles.brief}
        className={`flex min-h-0 flex-1 flex-col border-border bg-bg lg:w-[360px] lg:min-w-[320px] lg:flex-none lg:shrink lg:border-e xl:w-[420px] 2xl:w-[460px] ${
          pane === 'draft' ? 'max-lg:hidden' : ''
        }`}
      >
        <div className="hidden h-14 shrink-0 items-center gap-3 border-b border-border/70 px-[22px] md:flex">
          <h1 className="truncate text-[15px] leading-[22px] font-medium">{t.modeTitles.brief}</h1>
        </div>
        <div className="flex-1 overflow-y-auto px-4 pb-4 md:px-[22px]">
          {runs.length > 0 ? (
            <div className="flex flex-col gap-6 pt-2">
              {runs.map((run) => (
                <Conversation
                  key={run.id}
                  run={run}
                  lang={lang}
                  ctx={getCtx(run)}
                  running={!run.result && !run.error}
                  onRetry={() => onRetry(run)}
                />
              ))}
              <div ref={endRef} />
            </div>
          ) : (
            <div className="flex flex-col gap-3.5 pt-6 md:pt-8">
              <h2 className="text-[22px] leading-[30px] font-medium tracking-[-0.01em] rtl:leading-[38px] rtl:tracking-normal">
                {t.draftHeading}
              </h2>
              <p className="text-body text-fg-muted">{t.draftIntro}</p>
              <div className="mt-2 flex flex-col gap-2">
                {t.starters.brief.map((text) => (
                  <button
                    key={text}
                    type="button"
                    onClick={() => setDraft(text)}
                    className="rounded-xl border border-border bg-bg-elevated px-3.5 py-2.5 text-start text-[14px] leading-5 font-medium shadow-card transition-colors duration-150 hover:border-primary-border hover:bg-bg-subtle rtl:leading-6"
                  >
                    {text}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="px-3 pt-2 pb-3 md:px-[22px] md:pt-3.5 md:pb-5">
          <Composer
            mode="brief"
            lang={lang}
            running={running}
            onSubmit={onSubmit}
            onStop={onStop}
            draft={draft}
            setDraft={setDraft}
            placeholder={t.draftPlaceholder}
          />
          <p className="mt-2 hidden text-center text-caption text-fg-muted md:block">{t.disclaimer}</p>
        </div>
      </section>

      {/* Editor */}
      <main
        className={`bg-grid min-h-0 min-w-0 flex-1 flex-col ${pane === 'conversation' ? 'hidden lg:flex' : 'flex'}`}
      >
        {answered && answeredCtx ? (
          <Editor result={answered} lang={lang} ctx={answeredCtx} onOpenPassage={onOpenPassage} />
        ) : (
          <>
            <div className="hidden h-14 shrink-0 items-center border-b border-border bg-bg/85 px-6 text-[15px] font-medium text-fg-muted backdrop-blur-sm md:flex">
              {t.draftPane}
            </div>
            <div className="m-4 flex flex-1 flex-col items-center justify-center gap-2.5 rounded-2xl border-[1.5px] border-dashed border-border-strong bg-bg-elevated/70 p-6 text-center md:m-7 md:mt-6">
              {running ? <Spinner size={20} /> : <FileText size={28} strokeWidth={1.6} className="text-primary/70" />}
              <span className="text-[15px] font-medium">{running ? t.drafting : t.draftEmptyTitle}</span>
              {!running && (
                <span className="max-w-[360px] text-caption text-fg-muted">
                  {t.draftEmptyBody} <PlaceholderToken>{t.draftEmptyToken}</PlaceholderToken>.
                </span>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  )
}

function Conversation({
  run,
  lang,
  ctx,
  running,
  onRetry,
}: {
  run: DraftRun
  lang: Lang
  ctx: CiteContext | null
  running: boolean
  onRetry: () => void
}) {
  const t = COPY[lang]
  const { input, result } = run
  const brief = input.kind === 'brief' ? input.brief : ''
  const outcome = result?.trace.outcome
  const draft = result && outcome === 'answered' ? finalDetail<DraftResult>(result) : null
  const status = !result
    ? t.drafting
    : outcome === 'refused'
      ? t.refusedHeader
      : outcome === 'answered'
        ? t.grounded(new Set(result.record.citations.map((c) => `${c.text}|${c.article}`)).size)
        : t.fallbackHeader

  const resultLang = result?.trace.language
  const resultDir = resultLang === 'ar' ? 'rtl' : 'ltr'

  return (
    <div className="flex flex-col gap-[18px]">
      <UserMessageBubble
        copyText={brief}
        copyLabel={t.copyMessage}
        copiedLabel={t.copied}
        className="max-w-[min(340px,88%)] self-end"
      >
        <span dir="auto">{brief}</span>
      </UserMessageBubble>

      <div className="flex flex-col gap-2.5">
        <div className="flex items-center gap-2.5 text-small text-fg-muted">
          <Logo size={20} />
          {running && <Spinner />}
          <span>{status}</span>
        </div>
        <ProgressSteps steps={run.steps} running={running} kind="brief" lang={lang} />
      </div>

      {run.error && <TaskError error={run.error} lang={lang} onRetry={onRetry} />}
      {result && outcome !== 'answered' && (
        <div className="space-y-2">
          <FindingTag status="refused" label={outcome === 'refused' ? t.refusedHeader : t.fallbackHeader} />
          <p className="text-body" lang={resultLang} dir={resultDir}>
            {result.record.answer}
          </p>
          {result.record.answer && (
            <div className="pt-1">
              <CopyButton text={result.record.answer} label={t.copy} copiedLabel={t.copied} />
            </div>
          )}
        </div>
      )}

      {draft && ctx && draft.notes.length > 0 && (
        <section className="rounded-xl border border-border bg-bg-subtle px-4 py-3.5">
          <h3 className="mb-1.5 text-small font-semibold">{t.notes}</h3>
          <ul lang={resultLang} dir={resultDir} className="list-disc space-y-1.5 ps-5 text-body">
            {draft.notes.map((note, i) => (
              <li key={i}>
                <CitedText text={note} ctx={ctx} />
              </li>
            ))}
          </ul>
        </section>
      )}
      {draft && draft.missing.length > 0 && (
        <section className="rounded-xl border border-border bg-bg-subtle px-4 py-3.5">
          <h3 className="mb-1.5 text-small font-semibold">{t.missingFacts}</h3>
          <ul lang={resultLang} dir={resultDir} className="list-disc space-y-1 ps-5 text-body">
            {draft.missing.map((fact, i) => (
              <li key={i}>{fact}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

/**
 * The draft with its properties and obligations. Given `values` and `onValues` (a scenario tree's
 * draft leaf), each placeholder also gets a field: what the user types fills the text shown and
 * copied, and is never sent to the model.
 */
export function Editor({
  result,
  lang,
  ctx,
  onOpenPassage,
  values,
  onValues,
}: {
  result: TaskResult
  lang: Lang
  ctx: CiteContext
  onOpenPassage: (id: string) => void
  values?: Record<string, string>
  onValues?: (values: Record<string, string>) => void
}) {
  const t = COPY[lang]
  const [tab, setTab] = useState<'draft' | 'obligations'>('draft')
  const [copied, setCopied] = useState(false)
  const draft = finalDetail<DraftResult>(result)
  const document = fillPlaceholders(draft?.document ?? result.record.answer, values)
  const language = result.trace.language
  const obligations = draftObligations(result)
  const covered = obligations.filter((o) => o.status === 'covered').length
  const placeholders = draft?.placeholders.length ?? 0

  const copy = async () => {
    await navigator.clipboard.writeText(document)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <>
      <div className="flex h-14 shrink-0 items-center gap-2.5 border-b border-border bg-bg/85 px-4 backdrop-blur-sm md:px-7">
        <h2 className="min-w-0 truncate text-[15px] font-medium">
          {draft?.doc_type ? (
            lang === language ? (
              t.draftTitle(draft.doc_type)
            ) : (
              <>
                <bdi lang={language} dir={language === 'ar' ? 'rtl' : 'ltr'}>
                  {draft.doc_type}
                </bdi>
                {' — '}
                {t.draftPane.toLowerCase()}
              </>
            )
          ) : (
            t.draftPane
          )}
        </h2>
        <button
          type="button"
          onClick={() => downloadDraftPdf({ title: draft?.doc_type || t.draftPane, markdown: document, language })}
          title={t.downloadPdfHint}
          className="ms-auto flex h-9 shrink-0 items-center gap-2 rounded-[10px] border border-border bg-bg-elevated px-3.5 text-[13.5px] font-medium shadow-xs transition-colors duration-150 hover:bg-bg-subtle"
        >
          <Download size={15} strokeWidth={1.7} />
          <span className="max-sm:sr-only">{t.downloadPdf}</span>
        </button>
        <button
          type="button"
          onClick={copy}
          className="flex h-9 shrink-0 items-center gap-2 rounded-[10px] bg-primary-bg px-3.5 text-[13.5px] font-medium text-on-primary transition-colors duration-150 hover:bg-primary-bg-hover active:scale-[0.98]"
        >
          <Copy size={15} strokeWidth={1.7} />
          {copied ? t.copied : t.copyText}
        </button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <dl className="flex flex-col gap-0.5 px-4 pt-4 pb-2 md:px-7">
          {draft?.doc_type && (
            <PropertyRow label={t.propType}>
              <Tag>
                <bdi lang={language} dir={language === 'ar' ? 'rtl' : 'ltr'}>
                  {draft.doc_type}
                </bdi>
              </Tag>
            </PropertyRow>
          )}
          <PropertyRow label={t.propLanguage}>
            <Tag>{t.twinLabel[language]}</Tag>
          </PropertyRow>
          {obligations.length > 0 && (
            <PropertyRow label={t.propObligations}>
              <Tag>{t.obligationsCovered(covered, obligations.length)}</Tag>
              <button
                type="button"
                onClick={() => setTab('obligations')}
                className="ms-2 text-[13px] text-primary underline-offset-2 hover:underline"
              >
                {t.seeList}
              </button>
            </PropertyRow>
          )}
          {placeholders > 0 && (
            <PropertyRow label={t.propToFill}>
              <Tag tint>{t.placeholderCount(placeholders)}</Tag>
            </PropertyRow>
          )}
        </dl>
        {onValues && draft && placeholders > 0 && (
          <PlaceholderFields
            tokens={draft.placeholders}
            values={values}
            onValues={onValues}
            language={language}
            className="mx-4 mt-2 rounded-xl border border-border bg-bg-elevated p-3.5 sm:grid-cols-2 md:mx-7"
          />
        )}

        <div className="mx-3 mt-2 mb-6 flex flex-col rounded-xl border border-border bg-bg-elevated shadow-card md:mx-7">
          <div className="flex h-[46px] shrink-0 items-center border-b border-border px-3.5">
            <div role="tablist" className="ms-auto flex gap-0.5 rounded-[9px] border border-border bg-bg-segment p-0.5">
              {(['draft', 'obligations'] as const).map((key) => (
                <button
                  key={key}
                  role="tab"
                  type="button"
                  aria-selected={tab === key}
                  onClick={() => setTab(key)}
                  className={`h-7 rounded-[6px] px-2.5 text-[13px] font-medium transition-colors duration-150 ${
                    tab === key ? 'bg-bg-elevated text-fg shadow-xs ring-1 ring-border' : 'text-fg-muted hover:text-fg'
                  }`}
                >
                  {key === 'draft' ? t.draftPane : t.propObligations}
                </button>
              ))}
            </div>
          </div>
          {tab === 'draft' ? (
            <article
              role="tabpanel"
              lang={language}
              dir={language === 'ar' ? 'rtl' : 'ltr'}
              className="law-body max-w-[720px] px-5 py-5 md:px-10 md:py-[26px]"
            >
              <CitedMarkdown text={document} ctx={ctx} />
            </article>
          ) : (
            <div role="tabpanel" className="px-4 py-2 md:px-6">
              {obligations.length ? (
                obligations.map((o) => (
                  <ObligationRow
                    key={o.id}
                    obligation={o}
                    lang={lang}
                    resultLang={language}
                    onOpenPassage={onOpenPassage}
                  />
                ))
              ) : (
                <p className="py-4 text-body text-fg-muted">{t.noObligations}</p>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  )
}

/**
 * A field per placeholder of a draft. What the user types fills the text shown, copied and saved
 * as PDF, and is never sent to the model.
 */
export function PlaceholderFields({
  tokens,
  values,
  onValues,
  language,
  className = '',
}: {
  tokens: string[]
  values?: Record<string, string>
  onValues: (values: Record<string, string>) => void
  language: Language
  className?: string
}) {
  return (
    <div className={`grid gap-2.5 ${className}`}>
      {tokens.map((token) => (
        <label key={token} className="flex min-w-0 flex-col items-start gap-1">
          <PlaceholderToken>{token}</PlaceholderToken>
          <input
            value={values?.[token] ?? ''}
            onChange={(e) => onValues({ ...values, [token]: e.target.value })}
            dir="auto"
            lang={language}
            className="h-9 w-full rounded-md border border-border bg-bg px-3 text-small outline-none focus:border-border-strong"
          />
        </label>
      ))}
    </div>
  )
}

function PropertyRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[104px_1fr] items-center gap-2 py-1 text-[13px] md:grid-cols-[120px_1fr]">
      <dt className="text-fg-muted">{label}</dt>
      <dd className="flex items-center">{children}</dd>
    </div>
  )
}

function Tag({ children, tint }: { children: ReactNode; tint?: boolean }) {
  return (
    <span
      className={`inline-flex min-h-7 items-center rounded-md px-2.5 py-0.5 text-[13px] ${
        tint ? 'bg-primary-tint text-primary' : 'bg-bg-muted text-fg'
      }`}
    >
      {children}
    </span>
  )
}

function ObligationRow({
  obligation,
  lang,
  resultLang,
  onOpenPassage,
}: {
  obligation: Obligation
  lang: Lang
  resultLang: Lang
  onOpenPassage: (id: string) => void
}) {
  const t = COPY[lang]
  const tag =
    obligation.status === 'covered' ? (
      <FindingTag status="satisfied" label={t.covered} />
    ) : (
      <FindingTag status={obligation.status} label={t.findings[obligation.status]} />
    )
  return (
    <div className="grid gap-x-4 gap-y-1.5 border-t border-bg-active py-3.5 first:border-t-0 md:grid-cols-[128px_1fr]">
      <div className="pt-0.5">{tag}</div>
      <div className="min-w-0">
        <p className="text-body" lang={resultLang} dir={resultLang === 'ar' ? 'rtl' : 'ltr'}>
          {obligation.text}
        </p>
        {obligation.passages[0] && (
          <button
            type="button"
            onClick={() => onOpenPassage(obligation.passages[0])}
            className="mt-1 text-[13px] text-primary underline-offset-2 hover:underline"
          >
            {t.openSource}
          </button>
        )}
      </div>
    </div>
  )
}
