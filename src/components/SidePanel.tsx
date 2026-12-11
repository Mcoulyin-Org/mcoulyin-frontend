// The side panel (Design.md §8.5): Progression, Source n, Propriétés.

import { Check, ChevronDown, ChevronLeft, ChevronRight, Copy, Download, ExternalLink, X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { atPage, gazetteUrl, getPassage, hasLocalGazette } from '../api/client'
import type { Language, Passage, PassageView, TaskKind, TraceStep } from '../api/types'
import { COPY, formatDate, type Lang } from '../i18n'
import { formatCitation, type Source } from '../lib/citations'
import { describeError } from '../lib/errors'
import { runningStep, stepFact } from '../lib/steps'
import { Spinner } from './ui'

function Section({ title, meta, children }: { title: string; meta?: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(true)
  return (
    <section className="border-b border-border">
      <div className="flex w-full items-center justify-between gap-2 px-4 py-3">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          className="flex min-w-0 flex-1 items-center gap-1.5 text-start"
        >
          <span className="text-[14px] leading-5 font-semibold">{title}</span>
          <ChevronDown
            size={14}
            strokeWidth={1.6}
            className={`text-fg-muted ${open ? '' : '-rotate-90 rtl:rotate-90'}`}
          />
        </button>
        {meta && <span className="flex shrink-0 items-center gap-1 text-[13px] text-fg-muted">{meta}</span>}
      </div>
      {open && <div className="px-4 pb-4">{children}</div>}
    </section>
  )
}

export function ProgressSteps({
  steps,
  running,
  kind,
  lang,
}: {
  steps: TraceStep[]
  running: boolean
  kind: TaskKind
  lang: Lang
}) {
  const t = COPY[lang]
  const next = running ? runningStep(kind, steps) : null
  return (
    <ol className="space-y-2" aria-live="polite">
      {steps.map((step) => {
        const fact = stepFact(step)
        return (
          <li key={step.index} className="flex items-start gap-2.5 text-small" title={step.title}>
            <span className="mt-[3px] flex size-3.5 shrink-0 items-center justify-center text-primary">
              {step.kind === 'error' ? '!' : <Check size={14} strokeWidth={2} />}
            </span>
            <span className="min-w-0 text-fg-muted">
              {t.stepNames[step.kind] ?? step.kind}
              {fact && ` · ${fact.unit === 'passages' ? t.stepPassages(fact.count) : t.stepClauses(fact.count)}`}
            </span>
          </li>
        )
      })}
      {running && (
        <li className="flex items-center gap-2.5 text-small">
          <Spinner />
          <span>{next ? t.stepNames[next] : t.running}</span>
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
      className="law rounded-xl border border-border bg-bg-elevated px-3.5 py-3 shadow-card"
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

/**
 * The JO page. Mounted as soon as a passage loads, hidden behind the Passage tab, so the page is
 * ready when the tab opens. Keyed by file and page: PDF viewers ignore a change of #page alone.
 */
function GazettePage({ passage, lang, hidden }: { passage: Passage; lang: Lang; hidden: boolean }) {
  const t = COPY[lang]
  const [local, setLocal] = useState<{ url: string; ok: boolean } | null>(null)
  useEffect(() => {
    let live = true
    hasLocalGazette(passage.pdf_url).then((ok) => live && setLocal({ url: passage.pdf_url, ok }))
    return () => {
      live = false
    }
  }, [passage.pdf_url])
  const known = local?.url === passage.pdf_url ? local.ok : null

  if (known === null)
    return hidden ? null : (
      <div className="flex h-[min(520px,60vh)] items-center justify-center gap-2 rounded-xl border border-border bg-bg-elevated text-small text-fg-muted">
        <Spinner /> {t.running}
      </div>
    )
  if (!known)
    return hidden ? null : (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border-strong bg-bg-elevated px-4 py-8 text-center">
        <p className="text-small text-fg-muted">{t.noPagePreview}</p>
        <a
          href={atPage(passage.source_url, passage.page_start)}
          target="_blank"
          rel="noreferrer"
          className="flex h-9 items-center justify-center gap-2 rounded-[10px] bg-primary-bg px-4 text-[13.5px] font-medium text-on-primary transition-colors hover:bg-primary-bg-hover"
        >
          <Download size={14} strokeWidth={1.6} />
          {t.downloadGazette}
        </a>
      </div>
    )
  return (
    <iframe
      key={`${passage.pdf_file}#${passage.page_start}`}
      hidden={hidden}
      title={`${t.pageTab} ${passage.pdf_file}, ${t.pageShort} ${passage.page_start}`}
      src={atPage(gazetteUrl(passage.pdf_url), passage.page_start)}
      className="h-[min(520px,60vh)] w-full rounded-xl border border-border bg-bg-elevated"
    />
  )
}

/** The small page outline from C1-Ask; opens the Page du JO tab. */
function PageThumb({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex h-[84px] w-16 shrink-0 flex-col gap-1 rounded-[6px] border border-border bg-bg-elevated p-[7px] transition-colors hover:border-primary-border"
    >
      <i className="block h-[3px] w-full bg-[var(--color-thumb-bar)]" />
      <i className="block h-[3px] w-4/5 bg-[var(--color-thumb-bar)]" />
      <i className="block h-2.5 w-full bg-primary-border" />
      <i className="block h-[3px] w-full bg-[var(--color-thumb-bar)]" />
      <i className="block h-[3px] w-[70%] bg-[var(--color-thumb-bar)]" />
      <i className="block h-[3px] w-full bg-[var(--color-thumb-bar)]" />
    </button>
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

/**
 * Every source of the answer, listed as soon as it arrives: the reference as cited, then the
 * text's title and its JO issue and page once the passage loads. A row opens its passage.
 */
function SourceList({
  sources,
  activeId,
  onSelect,
  lang,
  language,
}: {
  sources: Source[]
  activeId: string | null
  onSelect: (passageId: string) => void
  lang: Lang
  language: Language
}) {
  const t = COPY[lang]
  const [details, setDetails] = useState<Record<string, Passage>>({})
  const ids = sources.map((s) => s.passageId).filter((id): id is string => !!id)
  const key = ids.join(' ')

  useEffect(() => {
    if (!key) return
    const controller = new AbortController()
    for (const id of key.split(' '))
      getPassage(id, controller.signal)
        .then((view) => setDetails((d) => ({ ...d, [id]: view.passage })))
        .catch(() => {}) // the row keeps the reference alone
    return () => controller.abort()
  }, [key])

  return (
    <ol className="space-y-1.5">
      {sources.map((source) => {
        const passage = source.passageId ? details[source.passageId] : undefined
        const active = !!source.passageId && source.passageId === activeId
        return (
          <li key={source.n}>
            <button
              type="button"
              disabled={!source.passageId}
              onClick={() => source.passageId && onSelect(source.passageId)}
              aria-current={active || undefined}
              className={`flex w-full items-start gap-2.5 rounded-lg border px-3 py-2.5 text-start transition-colors duration-150 disabled:cursor-default ${
                active
                  ? 'border-primary-border bg-primary-tint'
                  : 'border-border bg-bg-elevated hover:border-primary-border hover:bg-bg-muted'
              }`}
            >
              <span className="mt-px flex size-5 shrink-0 items-center justify-center rounded-full bg-bg-muted text-[11px] font-semibold text-fg-muted">
                {source.n}
              </span>
              <span className="min-w-0 flex-1">
                <bdi dir="auto" className="block text-[13.5px] leading-5 font-medium text-fg">
                  {formatCitation(source.citation, language)}
                </bdi>
                {passage && (
                  <>
                    <span
                      dir="auto"
                      lang={passage.language}
                      className="mt-0.5 line-clamp-2 text-[12.5px] leading-[18px] text-fg-muted"
                    >
                      {passage.text_title}
                    </span>
                    <span className="mt-1 block text-[12px] text-fg-muted">
                      {t.joIssue(passage.issue_number, formatDate(passage.issue_date, lang), passage.page_start)}
                    </span>
                  </>
                )}
              </span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}

export function SourceSection({
  sources,
  passageId,
  onSelect,
  lang,
  emptyNote,
  emptyTitle,
  sourceLanguage,
}: {
  sources: Source[]
  passageId: string | null
  onSelect: (passageId: string) => void
  lang: Lang
  /** The answer's language, so references read as they do in the text. Defaults to the UI's. */
  sourceLanguage?: Language
  /** Shown under "Pas encore de source": why the list is empty (still checking, or refused). */
  emptyNote?: string
  /** Replaces "Pas encore de source" when no source will come (a refused answer). */
  emptyTitle?: string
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
        setLoaded({ id: passageId, error: unknown ? t.unknownId : describeError(e, t) })
      })
    return () => controller.abort()
  }, [passageId, t])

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
      <span className="flex items-center gap-0.5">
        <button
          type="button"
          disabled={position <= 0}
          aria-label={t.prevSource}
          onClick={() => page(-1)}
          className="rounded p-0.5 hover:bg-bg-muted disabled:pointer-events-none disabled:opacity-30"
        >
          <ChevronLeft size={14} strokeWidth={1.6} className="rtl:-scale-x-100" />
        </button>
        <bdi dir="ltr">
          {position + 1} / {sources.length}
        </bdi>
        <button
          type="button"
          disabled={position >= sources.length - 1}
          aria-label={t.nextSource}
          onClick={() => page(1)}
          className="rounded p-0.5 hover:bg-bg-muted disabled:pointer-events-none disabled:opacity-30"
        >
          <ChevronRight size={14} strokeWidth={1.6} className="rtl:-scale-x-100" />
        </button>
      </span>
    ) : null

  const title = position >= 0 ? `${t.source} ${sources[position].n}` : t.source

  const list =
    sources.length > 0 ? (
      <Section title={t.sources} meta={sources.length}>
        <SourceList sources={sources} activeId={passageId} onSelect={onSelect} lang={lang} language={sourceLanguage ?? lang} />
      </Section>
    ) : null

  if (!passageId && list) return list
  if (!passageId)
    return (
      <Section title={t.source}>
        <div className="rounded-md border border-dashed border-border-strong px-3 py-6 text-center text-small text-fg-muted">
          {emptyTitle ?? t.noSourceYet}
          {emptyNote && <span className="mt-1 block text-caption">{emptyNote}</span>}
        </div>
      </Section>
    )

  return (
    <>
      {list}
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
            <div className="flex rounded-[11px] border border-border bg-bg-segment p-[3px]" role="tablist">
              {(['passage', 'page'] as const).map((key) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={tab === key}
                  onClick={() => setTab(key)}
                  className={`h-8 flex-1 rounded-[8px] text-small font-medium transition-colors duration-150 ${
                    tab === key ? 'bg-bg-elevated text-fg shadow-xs ring-1 ring-border' : 'text-fg-muted hover:text-fg'
                  }`}
                >
                  {key === 'passage' ? t.passageTab : t.pageTab}
                </button>
              ))}
            </div>
            {tab === 'passage' && (
              <>
                <p
                  className="law-title"
                  lang={view.passage.language}
                  dir={view.passage.language === 'ar' ? 'rtl' : 'ltr'}
                >
                  {view.passage.text_title}
                </p>
                <PassageQuote view={view} activeId={passageId} />
              </>
            )}
            <GazettePage passage={view.passage} lang={lang} hidden={tab !== 'page'} />
            <div className="flex items-center gap-3">
              {tab === 'passage' && <PageThumb onClick={() => setTab('page')} label={t.pageTab} />}
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <p className="text-[13px] text-fg-muted">
                  {t.joIssue(
                    view.passage.issue_number,
                    formatDate(view.passage.issue_date, lang),
                    view.passage.page_start,
                  )}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={atPage(gazetteUrl(view.passage.pdf_url), view.passage.page_start)}
                    target="_blank"
                    rel="noreferrer"
                    className="flex h-9 flex-1 items-center justify-center gap-2 rounded-[10px] border border-border-strong bg-bg-elevated px-3 text-[13.5px] font-medium transition-colors hover:border-primary-border hover:bg-bg-muted"
                  >
                    {t.openGazette}
                    <ExternalLink size={14} strokeWidth={1.6} className="rtl:-scale-x-100" />
                  </a>
                  <a
                    href={atPage(view.passage.source_url, view.passage.page_start)}
                    target="_blank"
                    rel="noreferrer"
                    className="flex h-9 items-center px-1 text-small text-primary underline-offset-2 hover:underline"
                  >
                    {t.officialSite}
                  </a>
                </div>
              </div>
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
              <span className="flex min-w-0 items-center gap-1">
                <bdi dir="ltr" title={view.passage.passage_id} className="min-w-0 truncate font-mono text-[11.5px]">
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

/** `onClose` adds a top bar with a close button, for layouts without the main header (drafting).
 * `sheet` shows the panel as a bottom sheet over the page, the phone layout (M-FR-Evidence). */
export function SidePanel({
  children,
  onClose,
  closeLabel,
  sheet,
  dismiss,
}: {
  children: ReactNode
  onClose?: () => void
  closeLabel?: string
  sheet?: { title: string; onClose: () => void }
  dismiss?: () => void
}) {
  useEffect(() => {
    if (!sheet) return
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && sheet.onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sheet])

  if (sheet) {
    return (
      <div className="fixed inset-0 z-40 md:hidden">
        <div
          aria-hidden
          onClick={sheet.onClose}
          className="absolute inset-0 bg-scrim animate-[fade_160ms_ease-out]"
        />
        <div
          role="dialog"
          aria-modal="true"
          aria-label={sheet.title}
          className="absolute inset-x-0 top-14 bottom-0 flex flex-col rounded-t-2xl border-t border-border bg-bg-subtle shadow-pop animate-[sheet_220ms_var(--ease-atelier)]"
        >
          <i aria-hidden className="mt-2 mb-1 h-1 w-10 self-center rounded-full bg-border-strong" />
          <div className="flex shrink-0 items-center justify-between border-b border-border ps-4 pe-2 pb-1">
            <span className="text-[15px] font-semibold">{sheet.title}</span>
            <button
              type="button"
              onClick={sheet.onClose}
              aria-label={closeLabel}
              autoFocus
              className="flex size-11 items-center justify-center rounded-md text-fg-icon active:bg-bg-muted"
            >
              <X size={20} strokeWidth={1.6} />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]">
            {children}
          </div>
        </div>
      </div>
    )
  }

  // From 768px to 1023px (and up to 1279px when drafting) the panel floats over the page with a scrim.
  const close = onClose ?? dismiss
  const floatUntilXl = Boolean(onClose)
  return (
    <>
      {close && (
        <div
          aria-hidden
          onClick={close}
          className={`fixed inset-0 z-30 hidden bg-scrim md:block ${floatUntilXl ? 'xl:hidden' : 'lg:hidden'}`}
        />
      )}
      <aside
        role="complementary"
        className={`hidden shrink-0 flex-col overflow-y-auto border-s border-border bg-bg-subtle md:flex ${
          floatUntilXl
            ? 'max-xl:fixed max-xl:inset-y-0 max-xl:end-0 max-xl:z-40 max-xl:w-[min(380px,90vw)] max-xl:shadow-pop xl:w-[380px]'
            : 'max-lg:fixed max-lg:inset-y-0 max-lg:end-0 max-lg:z-40 max-lg:w-[min(380px,90vw)] max-lg:shadow-pop lg:w-[340px] xl:w-[380px]'
        }`}
      >
        {close && (
          <div
            className={`flex h-14 shrink-0 items-center justify-end border-b border-border px-3 ${onClose ? '' : 'lg:hidden'}`}
          >
            <button
              type="button"
              onClick={close}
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
    </>
  )
}

export { Section }
