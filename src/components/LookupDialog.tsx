// Open a passage by its ID (S-FR-Lookup): a dialog over the page, no model call. Enter opens the
// passage in the side panel, Cmd/Ctrl+Enter its twin in the other language, Esc closes.

import { Search } from 'lucide-react'
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { getPassage } from '../api/client'
import { PASSAGE_ID_RE, type PassageView } from '../api/types'
import { COPY, type Lang } from '../i18n'
import { describeError } from '../lib/errors'
import { Spinner } from './ui'

export function LookupDialog({
  lang,
  onOpen,
  onAsk,
  onClose,
}: {
  lang: Lang
  onOpen: (passageId: string) => void
  onAsk: (question: string) => void
  onClose: () => void
}) {
  const t = COPY[lang]
  const [value, setValue] = useState('')
  const [loaded, setLoaded] = useState<{ id: string; view?: PassageView; error?: string } | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const id = value.trim()
  const valid = PASSAGE_ID_RE.test(id)
  const current = loaded?.id === id ? loaded : null
  const view = current?.view ?? null

  useEffect(() => input.current?.focus(), [])

  useEffect(() => {
    if (!valid) return
    const controller = new AbortController()
    const timer = setTimeout(() => {
      getPassage(id, controller.signal)
        .then((v) => setLoaded({ id, view: v }))
        .catch((e) => {
          if (e.name === 'AbortError') return
          const unknown = e.status === 404 || e.status === 422
          setLoaded({ id, error: unknown ? t.unknownId : describeError(e, t) })
        })
    }, 150)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [id, valid, t])

  const ask = () => {
    if (!view) return
    const p = view.passage
    const sep = p.language === 'ar' ? '، ' : ', '
    onAsk(t.askAbout(`${p.citation_text}${sep}${p.article_label || t.article}`))
  }

  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape') return onClose()
    if (event.key !== 'Enter' || !view) return
    event.preventDefault()
    if ((event.metaKey || event.ctrlKey) && view.twin) onOpen(view.twin.passage_id)
    else onOpen(view.passage.passage_id)
  }

  const p = view?.passage
  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-scrim px-4 pt-[min(12vh,120px)] backdrop-blur-[2px] animate-[fade_160ms_ease-out]"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.homeCards.lookup.title}
        onKeyDown={onKey}
        className="max-h-[80vh] w-[600px] max-w-full overflow-y-auto rounded-2xl border border-border bg-bg-elevated shadow-pop animate-[dialog-in_180ms_var(--ease-atelier)]"
      >
        <div className="flex h-[52px] items-center gap-2.5 border-b border-border px-4 focus-within:border-primary-border">
          <Search size={16} strokeWidth={1.6} className="shrink-0 text-fg-muted" />
          <input
            ref={input}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            aria-label={t.lookupPlaceholder}
            placeholder={t.lookupPlaceholder}
            dir={value ? 'ltr' : undefined}
            spellCheck={false}
            className="min-w-0 flex-1 bg-transparent font-mono text-[16px] text-fg outline-none placeholder:font-sans placeholder:text-fg-muted md:text-[14px]"
          />
          {valid && !current && <Spinner />}
          <kbd className="rounded-sm border border-border bg-bg-subtle px-1.5 font-mono text-[12px] text-fg-muted">Esc</kbd>
        </div>

        {(p || current?.error || (id && !valid)) && (
          <div className="flex flex-col gap-0.5 p-2">
            {p ? (
              <>
                <div className="px-2.5 pt-1.5 pb-1.5 text-[12px] font-semibold text-fg-muted">{t.passage}</div>
                <Row onClick={() => onOpen(p.passage_id)} kbd="⏎" active>
                  {t.open} ·{' '}
                  <bdi lang={p.language} dir={p.language === 'ar' ? 'rtl' : 'ltr'}>
                    {`${p.citation_text}${p.language === 'ar' ? '، ' : ', '}${p.article_label}`}
                  </bdi>{' '}
                  <span className="text-fg-muted">· {t.joShort(p.issue_number, p.issue_year, p.page_start)}</span>
                </Row>
                {view.twin && (
                  <Row onClick={() => onOpen(view.twin!.passage_id)} kbd="⌘⏎">
                    {t.openTwin[view.twin.language]} ·{' '}
                    <bdi lang={view.twin.language} dir={view.twin.language === 'ar' ? 'rtl' : 'ltr'}>
                      {view.twin.article_label}
                    </bdi>
                  </Row>
                )}
                <div className="px-2.5 pt-2.5 pb-1.5 text-[12px] font-semibold text-fg-muted">{t.actions}</div>
                <Row onClick={ask}>{t.askAboutText}</Row>
              </>
            ) : (
              <p className="px-2.5 py-2.5 text-[14px]">{current?.error ?? t.notAnId}</p>
            )}
          </div>
        )}

        <div className="border-t border-border px-4 py-2.5 text-caption text-fg-muted">{t.lookupNote}</div>
      </div>
    </div>
  )
}

function Row({
  children,
  onClick,
  kbd,
  active,
}: {
  children: ReactNode
  onClick: () => void
  kbd?: string
  active?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center justify-between gap-3 rounded-[9px] p-2.5 text-start text-[14px] transition-colors duration-150 hover:bg-bg-muted ${
        active ? 'bg-primary-tint/70 text-fg' : ''
      }`}
    >
      <span className="min-w-0">{children}</span>
      {kbd && <span className="shrink-0 font-mono text-[12px] text-fg-muted">{kbd}</span>}
    </button>
  )
}
