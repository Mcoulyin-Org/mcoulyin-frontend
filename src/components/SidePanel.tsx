// The side panel (Design.md §8.5): Progression, Source n, Propriétés.

import { Check, ChevronDown, ChevronLeft, ChevronRight, Copy, ExternalLink, X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { gazetteUrl, getPassage } from '../api/client'
import type { Passage, PassageView, TraceStep } from '../api/types'
import { USE_MOCK } from '../config'
import { COPY, formatDate, type Lang } from '../i18n'
import type { Source } from '../lib/citations'
import { Spinner } from './ui'

function Section({ title, meta, children }: { title: string; meta?: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(true)
  return (
    <section className="border-b border-border">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="flex w-full items-center justify-between px-4 py-3 text-start"
      >
        <span className="text-[14px] leading-5 font-semibold">{title}</span>
        <span className="flex items-center gap-1 text-[13px] text-fg-muted">
          {meta}
          <ChevronDown size={14} strokeWidth={1.6} className={open ? '' : '-rotate-90 rtl:rotate-90'} />
        </span>
      </button>
      {open && <div className="px-4 pb-4">{children}</div>}
    </section>
  )
}

export function ProgressSteps({
  steps,
  running,
  lang,
}: {
  steps: TraceStep[]
  running: boolean
  lang: Lang
}) {
  const t = COPY[lang]
  return (
    <ol className="space-y-2" aria-live="polite">
      {steps.map((step) => (
        <li key={step.index} className="flex items-start gap-2.5 text-small">
          <span className="mt-[3px] flex size-3.5 shrink-0 items-center justify-center text-primary">
            {step.kind === 'error' ? '!' : <Check size={14} strokeWidth={2} />}
          </span>
          <span className="min-w-0">
            <span className="text-fg-muted line-through decoration-fg-muted/40">
              {t.stepNames[step.kind] ?? step.kind}
            </span>
            <span className="block truncate text-caption text-fg-muted" title={step.title}>
              <bdi dir="ltr">{step.title}</bdi>
            </span>
          </span>
        </li>
      ))}
      {running && (
        <li className="flex items-center gap-2.5 text-small">
          <Spinner />
          <span>{t.running}</span>
        </li>
      )}
    </ol>
  )
}

function PassageQuote({ view, activeId }: { view: PassageView; activeId: string }) {
  const parts = view.article.length ? view.article : [view.passage]
  const lang = view.passage.language
  return (
    <div
      lang={lang}
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      className="law rounded-md border border-border bg-bg px-3.5 py-3"
    >
      {parts.map((part) => (
        <p
          key={part.passage_id}
          className={`mb-2 last:mb-0 ${part.passage_id === activeId ? 'rounded-[3px] bg-primary-tint/70' : ''}`}
          style={part.passage_id === activeId ? { animation: 'pulse-tint 160ms var(--ease-atelier)' } : undefined}
        >
          {highlightLabel(part)}
        </p>
      ))}
    </div>
  )
}

function highlightLabel(part: Passage): ReactNode {
  const label = part.article_label
  if (!label || !part.text.startsWith(label)) return part.text
  return (
    <>
      <mark className="rounded-[3px] bg-primary-tint px-0.5 font-semibold text-fg">{label}</mark>
      {part.text.slice(label.length)}
    </>
  )
}

function GazettePage({ passage, lang }: { passage: Passage; lang: Lang }) {
  const t = COPY[lang]
  if (USE_MOCK)
    return (
      <div className="flex h-[420px] items-center justify-center rounded-md border border-dashed border-border-strong bg-bg px-6 text-center text-small text-fg-muted">
        <span>
          <bdi dir="ltr">{passage.pdf_file}</bdi> · {t.pageShort} {passage.page_start}
          <br />
          <bdi dir="ltr">(mock)</bdi>
        </span>
      </div>
    )
  return (
    <iframe
      title={`${t.pageTab} ${passage.pdf_file}`}
      src={gazetteUrl(passage.pdf_url)}
      className="h-[520px] w-full rounded-md border border-border bg-bg"
    />
  )
}

function PropertyRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid min-h-[30px] grid-cols-[92px_1fr] items-baseline gap-2 text-[13px] leading-5">
      <span className="text-fg-muted">{label}</span>
      <span className="min-w-0 break-words">{children}</span>
    </div>
  )
}

export function SourceSection({
  sources,
  passageId,
  onSelect,
  lang,
}: {
  sources: Source[]
  passageId: string | null
  onSelect: (passageId: string) => void
  lang: Lang
}) {
  const t = COPY[lang]
  // Loaded results are keyed by ID, so a stale one is never shown while the next one loads.
  const [loaded, setLoaded] = useState<{ id: string; view?: PassageView; error?: string } | null>(null)
  const [tab, setTab] = useState<'passage' | 'page'>('passage')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!passageId) return
    const controller = new AbortController()
    getPassage(passageId, controller.signal)
      .then((view) => setLoaded({ id: passageId, view }))
      .catch((e) => {
        if (e.name === 'AbortError') return
        const unknown = e.status === 404 || e.status === 422
        setLoaded({ id: passageId, error: unknown ? t.unknownId : String(e.message) })
      })
    return () => controller.abort()
  }, [passageId, t.unknownId])

  const current = loaded?.id === passageId ? loaded : null
  const view = current?.view ?? null
  const error = current?.error ?? null

  const position = sources.findIndex((s) => s.passageId === passageId)
  const page = (delta: number) => {
    const next = sources[position + delta]
    if (next?.passageId) onSelect(next.passageId)
  }

  const meta =
    position >= 0 ? (
      <span className="flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
        <span
          role="button"
          tabIndex={0}
          aria-label={t.prevSource}
          onClick={() => page(-1)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              page(-1)
            }
          }}
          className={`rounded p-0.5 ${position > 0 ? 'hover:bg-bg-muted' : 'opacity-30'}`}
        >
          <ChevronLeft size={14} strokeWidth={1.6} className="rtl:-scale-x-100" />
        </span>
        <bdi dir="ltr">
          {position + 1} / {sources.length}
        </bdi>
        <span
          role="button"
          tabIndex={0}
          aria-label={t.nextSource}
          onClick={() => page(1)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              page(1)
            }
          }}
          className={`rounded p-0.5 ${position < sources.length - 1 ? 'hover:bg-bg-muted' : 'opacity-30'}`}
        >
          <ChevronRight size={14} strokeWidth={1.6} className="rtl:-scale-x-100" />
        </span>
      </span>
    ) : null

  const title = position >= 0 ? `${t.source} ${sources[position].n}` : t.source

  if (!passageId)
    return (
      <Section title={t.source}>
        <div className="rounded-md border border-dashed border-border-strong px-3 py-6 text-center text-small text-fg-muted">
          {t.noSourceYet}
        </div>
      </Section>
    )

  return (
    <>
      <Section title={title} meta={meta}>
        {error && (
          <div className="rounded-md border border-dashed border-border-strong px-3 py-4 text-small">
            {error}
            <div className="mt-1">
              <bdi dir="ltr" className="font-mono text-[12px] text-fg-muted">
                {passageId}
              </bdi>
            </div>
          </div>
        )}
        {!error && !view && (
          <div className="flex items-center gap-2 text-small text-fg-muted">
            <Spinner /> {t.running}
          </div>
        )}
        {view && (
          <div className="space-y-3">
            <div className="flex rounded-md bg-bg-segment p-[3px]" role="tablist">
              {(['passage', 'page'] as const).map((key) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={tab === key}
                  onClick={() => setTab(key)}
                  className={`h-8 flex-1 rounded-[8px] text-small ${
                    tab === key ? 'bg-bg text-fg ring-1 ring-border' : 'text-fg-muted'
                  }`}
                >
                  {key === 'passage' ? t.passageTab : t.pageTab}
                </button>
              ))}
            </div>
            {tab === 'passage' ? (
              <>
                <p
                  className="text-[13px] leading-5 font-semibold"
                  lang={view.passage.language}
                  dir={view.passage.language === 'ar' ? 'rtl' : 'ltr'}
                >
                  {view.passage.text_title}
                </p>
                <PassageQuote view={view} activeId={passageId} />
              </>
            ) : (
              <GazettePage passage={view.passage} lang={lang} />
            )}
            <p className="text-caption text-fg-muted">
              {t.joIssue(view.passage.issue_number, formatDate(view.passage.issue_date, lang), view.passage.page_start)}
            </p>
            <div className="flex flex-wrap gap-2">
              <a
                href={USE_MOCK ? view.passage.source_url : gazetteUrl(view.passage.pdf_url)}
                target="_blank"
                rel="noreferrer"
                className="flex h-9 items-center gap-2 rounded-md border border-border-strong bg-bg px-3 text-small hover:bg-bg-subtle"
              >
                {t.openGazette}
                <ExternalLink size={14} strokeWidth={1.6} className="rtl:-scale-x-100" />
              </a>
              <a
                href={view.passage.source_url}
                target="_blank"
                rel="noreferrer"
                className="flex h-9 items-center px-1 text-small text-primary underline-offset-2 hover:underline"
              >
                {t.officialSite}
              </a>
            </div>
          </div>
        )}
      </Section>
      {view && (
        <Section title={t.properties}>
          <div className="space-y-0.5">
            <PropertyRow label={t.text}>
              <bdi lang={view.passage.language} dir={view.passage.language === 'ar' ? 'rtl' : 'ltr'}>
                {view.passage.citation_text}
              </bdi>
            </PropertyRow>
            <PropertyRow label={t.article}>
              <bdi lang={view.passage.language} dir={view.passage.language === 'ar' ? 'rtl' : 'ltr'}>
                {view.passage.article_label}
              </bdi>
            </PropertyRow>
            <PropertyRow label={t.passage}>
              <span className="flex items-center gap-1">
                <bdi dir="ltr" className="font-mono text-[11.5px] whitespace-nowrap">
                  {view.passage.passage_id}
                </bdi>
                <button
                  type="button"
                  aria-label={t.copyId}
                  title={copied ? t.copied : t.copyId}
                  onClick={async () => {
                    await navigator.clipboard.writeText(view.passage.passage_id)
                    setCopied(true)
                    setTimeout(() => setCopied(false), 1200)
                  }}
                  className="rounded p-1 text-fg-muted hover:bg-bg-muted"
                >
                  {copied ? <Check size={13} /> : <Copy size={13} strokeWidth={1.6} />}
                </button>
              </span>
            </PropertyRow>
            {view.twin && (
              <PropertyRow label={t.twinLabel[view.twin.language]}>
                <button
                  type="button"
                  onClick={() => onSelect(view.twin!.passage_id)}
                  lang={view.twin.language}
                  className="text-start text-primary underline-offset-2 hover:underline"
                >
                  <bdi dir={view.twin.language === 'ar' ? 'rtl' : 'ltr'}>
                    {view.twin.citation_text}
                    {view.twin.language === 'ar' ? '، ' : ', '}
                    {view.twin.article_label}
                  </bdi>
                </button>
              </PropertyRow>
            )}
          </div>
        </Section>
      )}
    </>
  )
}

/** `onClose` adds a top bar with a close button, for layouts without the main header (drafting). */
export function SidePanel({
  children,
  onClose,
  closeLabel,
}: {
  children: ReactNode
  onClose?: () => void
  closeLabel?: string
}) {
  return (
    <aside
      role="complementary"
      className="flex w-[380px] shrink-0 flex-col overflow-y-auto border-s border-border bg-bg-subtle"
    >
      {onClose && (
        <div className="flex h-14 shrink-0 items-center justify-end border-b border-border px-3">
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            title={closeLabel}
            className="flex size-9 items-center justify-center rounded-md text-fg-icon hover:bg-bg-muted"
          >
            <X size={18} strokeWidth={1.6} />
          </button>
        </div>
      )}
      {children}
    </aside>
  )
}

export { Section }
