// Full-height mobile bottom sheet for Sources and Progression (Design.md §7.3 & §16).

import { Check, ChevronLeft, ChevronRight, Copy, ExternalLink, X } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { gazetteUrl, getPassage } from '../../api/client'
import type { Passage, PassageView, TraceStep } from '../../api/types'
import { USE_MOCK } from '../../config'
import { COPY, formatDate, type Lang } from '../../i18n'
import type { Source } from '../../lib/citations'
import { ProgressSteps } from '../SidePanel'
import { Spinner } from '../ui'
import { MOBILE_COPY } from './copy'

export type SheetMode = 'source' | 'progress' | null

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

export function EvidenceSheet({
  mode,
  onClose,
  lang,
  sources,
  passageId,
  onSelect,
  steps,
  running,
}: {
  mode: SheetMode
  onClose: () => void
  lang: Lang
  sources: Source[]
  passageId: string | null
  onSelect: (id: string) => void
  steps: TraceStep[]
  running: boolean
}) {
  const t = COPY[lang]
  const m = MOBILE_COPY[lang]
  const [loaded, setLoaded] = useState<{ id: string; view?: PassageView; error?: string } | null>(null)
  const [tab, setTab] = useState<'passage' | 'page'>('passage')
  const [copied, setCopied] = useState(false)
  const [dragY, setDragY] = useState(0)
  const touchStartY = useRef<number | null>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!mode) return
    closeBtn.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mode, onClose])

  useEffect(() => {
    if (mode !== 'source' || !passageId) return
    const controller = new AbortController()
    getPassage(passageId, controller.signal)
      .then((view) => setLoaded({ id: passageId, view }))
      .catch((e) => {
        if (e.name === 'AbortError') return
        const unknown = e.status === 404 || e.status === 422
        setLoaded({ id: passageId, error: unknown ? t.unknownId : String(e.message) })
      })
    return () => controller.abort()
  }, [mode, passageId, t.unknownId])

  if (!mode) return null

  const current = loaded?.id === passageId ? loaded : null
  const view = current?.view ?? null
  const error = current?.error ?? null
  const position = sources.findIndex((s) => s.passageId === passageId)

  const page = (delta: number) => {
    const next = sources[position + delta]
    if (next?.passageId) onSelect(next.passageId)
  }

  const title =
    mode === 'progress'
      ? t.progress
      : position >= 0
        ? m.sourceOf(position + 1, sources.length)
        : t.source

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-end bg-[rgb(26_28_27_/_0.24)]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        style={{
          transform: dragY > 0 ? `translateY(${dragY}px)` : undefined,
          transition: dragY === 0 ? 'transform 220ms var(--ease-atelier)' : 'none',
        }}
        className="flex max-h-[calc(100dvh-56px)] min-h-[55dvh] flex-col rounded-t-2xl bg-bg shadow-[var(--shadow-pop)]"
      >
        {/* Drag handle */}
        <div
          className="flex shrink-0 cursor-grab justify-center pt-2.5 pb-1"
          onTouchStart={(e) => {
            touchStartY.current = e.touches[0].clientY
          }}
          onTouchMove={(e) => {
            if (touchStartY.current === null) return
            const delta = e.touches[0].clientY - touchStartY.current
            if (delta > 0) setDragY(delta)
          }}
          onTouchEnd={() => {
            if (dragY > 70) onClose()
            setDragY(0)
            touchStartY.current = null
          }}
        >
          <span className="h-1 w-9 rounded-full bg-border-strong" />
        </div>

        {/* Sheet header */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border px-4 pb-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <h2 className="truncate text-[15px] leading-6 font-semibold">{title}</h2>
            {mode === 'source' && position >= 0 && sources.length > 1 && (
              <span className="flex items-center gap-0.5 text-small text-fg-muted">
                <button
                  type="button"
                  disabled={position <= 0}
                  aria-label={t.prevSource}
                  onClick={() => page(-1)}
                  className="flex size-8 items-center justify-center rounded-md hover:bg-bg-muted disabled:opacity-30"
                >
                  <ChevronLeft size={16} strokeWidth={1.6} className="rtl:-scale-x-100" />
                </button>
                <button
                  type="button"
                  disabled={position >= sources.length - 1}
                  aria-label={t.nextSource}
                  onClick={() => page(1)}
                  className="flex size-8 items-center justify-center rounded-md hover:bg-bg-muted disabled:opacity-30"
                >
                  <ChevronRight size={16} strokeWidth={1.6} className="rtl:-scale-x-100" />
                </button>
              </span>
            )}
          </div>
          <button
            ref={closeBtn}
            type="button"
            onClick={onClose}
            aria-label={m.close}
            className="flex size-11 shrink-0 items-center justify-center rounded-md text-fg-icon hover:bg-bg-muted"
          >
            <X size={20} strokeWidth={1.6} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 py-4">
          {mode === 'progress' ? (
            <ProgressSteps steps={steps} running={running} lang={lang} />
          ) : !passageId ? (
            <div className="rounded-md border border-dashed border-border-strong px-4 py-8 text-center text-small text-fg-muted">
              {t.noSourceYet}
            </div>
          ) : error ? (
            <div className="rounded-md border border-dashed border-border-strong px-4 py-5 text-small">
              {error}
              <div className="mt-1">
                <bdi dir="ltr" className="font-mono text-[12px] text-fg-muted">
                  {passageId}
                </bdi>
              </div>
            </div>
          ) : !view ? (
            <div className="flex items-center gap-2 py-4 text-small text-fg-muted">
              <Spinner /> {t.running}
            </div>
          ) : (
            <div className="space-y-4">
              {/* Segmented control: 40px items */}
              <div className="flex rounded-md bg-bg-segment p-[3px]" role="tablist">
                {(['passage', 'page'] as const).map((key) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={tab === key}
                    onClick={() => setTab(key)}
                    className={`h-10 flex-1 rounded-[8px] text-small font-medium ${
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
                    className="text-[14px] leading-5 font-semibold"
                    lang={view.passage.language}
                    dir={view.passage.language === 'ar' ? 'rtl' : 'ltr'}
                  >
                    {view.passage.text_title}
                  </p>
                  <div
                    lang={view.passage.language}
                    dir={view.passage.language === 'ar' ? 'rtl' : 'ltr'}
                    className="law rounded-md border border-border bg-bg-subtle px-3.5 py-3"
                  >
                    {(view.article.length ? view.article : [view.passage]).map((part) => (
                      <p
                        key={part.passage_id}
                        className={`mb-2 last:mb-0 ${part.passage_id === passageId ? 'rounded-[3px] bg-primary-tint/70' : ''}`}
                      >
                        {highlightLabel(part)}
                      </p>
                    ))}
                  </div>
                </>
              ) : USE_MOCK ? (
                <div className="flex h-[320px] items-center justify-center rounded-md border border-dashed border-border-strong bg-bg-subtle px-6 text-center text-small text-fg-muted">
                  <span>
                    <bdi dir="ltr">{view.passage.pdf_file}</bdi> · {t.pageShort} {view.passage.page_start}
                    <br />
                    <bdi dir="ltr">(mock)</bdi>
                  </span>
                </div>
              ) : (
                <iframe
                  title={`${t.pageTab} ${view.passage.pdf_file}`}
                  src={gazetteUrl(view.passage.pdf_url)}
                  className="h-[380px] w-full rounded-md border border-border bg-bg"
                />
              )}

              <p className="text-caption text-fg-muted">
                {t.joIssue(view.passage.issue_number, formatDate(view.passage.issue_date, lang), view.passage.page_start)}
              </p>

              {/* Properties */}
              <div className="space-y-1.5 border-t border-border pt-3 text-[13px] leading-5">
                <div className="grid grid-cols-[88px_1fr] gap-2">
                  <span className="text-fg-muted">{t.text}</span>
                  <bdi lang={view.passage.language} dir={view.passage.language === 'ar' ? 'rtl' : 'ltr'}>
                    {view.passage.citation_text}
                  </bdi>
                </div>
                <div className="grid grid-cols-[88px_1fr] gap-2">
                  <span className="text-fg-muted">{t.article}</span>
                  <bdi lang={view.passage.language} dir={view.passage.language === 'ar' ? 'rtl' : 'ltr'}>
                    {view.passage.article_label}
                  </bdi>
                </div>
                <div className="grid grid-cols-[88px_1fr] items-center gap-2">
                  <span className="text-fg-muted">{t.passage}</span>
                  <span className="flex items-center gap-1">
                    <bdi dir="ltr" className="truncate font-mono text-[11.5px]">
                      {view.passage.passage_id}
                    </bdi>
                    <button
                      type="button"
                      aria-label={t.copyId}
                      onClick={async () => {
                        await navigator.clipboard.writeText(view.passage.passage_id)
                        setCopied(true)
                        setTimeout(() => setCopied(false), 1200)
                      }}
                      className="flex size-8 shrink-0 items-center justify-center rounded-md text-fg-muted hover:bg-bg-muted"
                    >
                      {copied ? <Check size={14} /> : <Copy size={14} strokeWidth={1.6} />}
                    </button>
                  </span>
                </div>
                {view.twin && (
                  <div className="grid grid-cols-[88px_1fr] gap-2">
                    <span className="text-fg-muted">{t.twinLabel[view.twin.language]}</span>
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
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Pinned 48px primary CTA for source mode */}
        {mode === 'source' && view && (
          <div className="shrink-0 border-t border-border bg-bg px-4 py-3">
            <a
              href={USE_MOCK ? view.passage.source_url : gazetteUrl(view.passage.pdf_url)}
              target="_blank"
              rel="noreferrer"
              className="flex h-12 w-full items-center justify-center gap-2 rounded-md bg-ink px-4 text-[14.5px] font-medium text-white hover:bg-ink-hover"
            >
              {t.openGazette}
              <ExternalLink size={16} strokeWidth={1.6} className="rtl:-scale-x-100" />
            </a>
          </div>
        )}
      </div>
    </div>
  )
}
