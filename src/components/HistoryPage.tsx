// The list of finished tasks (S-FR-HistoryEmpty): search, a filter by kind, and the empty state.

import { FileCheck, History, MessageSquare, Pencil, Search } from 'lucide-react'
import { useState } from 'react'
import { PASSAGE_ID_RE, type TaskKind } from '../api/types'
import { COPY, type Lang } from '../i18n'
import type { HistoryEntry } from '../lib/history'

const KIND_ICONS = { question: MessageSquare, document: FileCheck, brief: Pencil }

export function HistoryPage({
  entries,
  lang,
  onOpen,
  onOpenPassage,
  onNewTask,
}: {
  entries: HistoryEntry[]
  lang: Lang
  onOpen: (entry: HistoryEntry) => void
  onOpenPassage: (passageId: string) => void
  onNewTask: () => void
}) {
  const t = COPY[lang]
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<TaskKind | 'all'>('all')
  const needle = query.trim().toLowerCase()
  const isId = PASSAGE_ID_RE.test(query.trim())
  const shown = entries.filter(
    (e) =>
      (kind === 'all' || e.kind === kind) &&
      (!needle || isId || `${e.title} ${e.instruction ?? ''}`.toLowerCase().includes(needle)),
  )
  const dateFormat = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-DZ-u-nu-latn' : 'fr-FR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })

  return (
    <main className="bg-grid flex min-w-0 flex-1 flex-col">
      <header className="hidden h-14 shrink-0 items-center border-b border-border bg-bg/85 px-6 backdrop-blur-sm md:flex">
        <span className="text-[15px] leading-[22px] font-medium">{t.history}</span>
      </header>
      <div className="flex-1 overflow-y-auto px-4 pt-2 pb-6 md:px-8 md:pt-6">
        <div className="mx-auto flex w-full max-w-[880px] flex-col gap-4 pt-4 md:pt-6">
          <h1 className="text-[24px] leading-8 font-medium rtl:leading-10">{t.history}</h1>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              if (isId) onOpenPassage(query.trim())
            }}
            className="flex h-11 items-center gap-2.5 rounded-xl border border-border bg-bg-elevated px-3.5 shadow-card transition-colors focus-within:border-primary-border"
          >
            <Search size={16} strokeWidth={1.6} className="shrink-0 text-fg-muted" />
            <label htmlFor="history-search" className="sr-only">
              {t.historySearchLabel}
            </label>
            <input
              id="history-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              dir={isId ? 'ltr' : query ? 'auto' : undefined}
              placeholder={t.historySearch}
              className="min-w-0 flex-1 bg-transparent text-[16px] text-fg outline-none placeholder:text-fg-muted md:text-[14px] rtl:leading-6"
            />
            {isId && (
              <button type="submit" className="shrink-0 text-small font-medium text-primary">
                {t.open} ⏎
              </button>
            )}
          </form>
          <div
            role="tablist"
            aria-label={t.historyFilter}
            className="flex w-max max-w-full gap-0.5 overflow-x-auto rounded-[11px] border border-border bg-bg-segment p-0.5"
          >
            {(['all', 'question', 'document', 'brief'] as const).map((key) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={kind === key}
                onClick={() => setKind(key)}
                className={`h-8 shrink-0 rounded-[8px] px-3 text-small transition-colors duration-150 ${
                  kind === key
                    ? 'bg-bg-elevated font-medium text-fg shadow-xs ring-1 ring-border'
                    : 'text-fg-muted hover:text-fg'
                }`}
              >
                {key === 'all' ? t.historyAll : t.historyKinds[key]}
              </button>
            ))}
          </div>

          {entries.length === 0 ? (
            <div className="mt-12 flex flex-col items-center gap-2.5 rounded-2xl border border-dashed border-border-strong bg-bg-elevated/75 px-6 py-12 text-center">
              <span className="flex size-12 items-center justify-center rounded-xl bg-primary-tint text-primary">
                <History size={22} strokeWidth={1.6} />
              </span>
              <span className="text-[16px] font-medium rtl:leading-7">{t.historyEmptyTitle}</span>
              <span className="text-small text-fg-muted">{t.historyEmptyBody}</span>
              <button
                type="button"
                onClick={onNewTask}
                className="mt-1.5 h-9 rounded-[10px] bg-primary-bg px-4 text-small font-medium text-on-primary transition-colors duration-150 hover:bg-primary-bg-hover active:scale-[0.98]"
              >
                {t.newTask}
              </button>
            </div>
          ) : shown.length === 0 ? (
            <p className="mt-12 text-center text-small text-fg-muted">{isId ? t.historyIdHint : t.historyNoMatch}</p>
          ) : (
            <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-bg-elevated/95 shadow-card">
              {shown.map((entry) => {
                const Icon = KIND_ICONS[entry.kind]
                const outcome = entry.result.trace.outcome
                return (
                  <li key={entry.id}>
                    <button
                      type="button"
                      onClick={() => onOpen(entry)}
                      className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-start transition-colors duration-150 hover:bg-bg-subtle active:bg-bg-muted"
                    >
                      <Icon size={18} strokeWidth={1.6} className="shrink-0 text-primary" />
                      <span className="min-w-0 flex-1">
                        {/* The title's own direction decides where it is cut; the side stays the page's */}
                        <span dir="auto" className="block truncate text-body font-medium ltr:text-left rtl:text-right">
                          {entry.title}
                        </span>
                        <span className="block text-caption text-fg-muted">
                          {t.historyKinds[entry.kind]} ·{' '}
                          {outcome === 'answered'
                            ? t.historyAnswered[entry.kind]
                            : outcome === 'refused'
                              ? t.refusedHeader
                              : t.fallbackHeader}
                          <span className="md:hidden"> · {dateFormat.format(new Date(entry.createdAt))}</span>
                        </span>
                      </span>
                      <span className="hidden shrink-0 text-caption text-fg-muted md:inline">
                        {dateFormat.format(new Date(entry.createdAt))}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </main>
  )
}
