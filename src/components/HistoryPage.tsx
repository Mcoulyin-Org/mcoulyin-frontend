// The list of saved conversations: search, filter by kind, date groups, rename, delete.

import { Check, FileCheck, History, MessageSquare, Pencil, Search, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { PASSAGE_ID_RE, type TaskKind } from '../api/types'
import { COPY, type Lang } from '../i18n'
import { groupConversations, type Conversation } from '../lib/history'
import { scenarioCount } from '../lib/tree'

const KIND_ICONS = { question: MessageSquare, document: FileCheck, brief: Pencil }

export function HistoryPage({
  entries,
  lang,
  onOpen,
  onRename,
  onDelete,
  onOpenPassage,
  onNewTask,
}: {
  entries: Conversation[]
  lang: Lang
  onOpen: (entry: Conversation) => void
  onRename: (chatId: string, title: string) => void
  onDelete: (chatId: string) => void
  onOpenPassage: (passageId: string) => void
  onNewTask: () => void
}) {
  const t = COPY[lang]
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<TaskKind | 'all'>('all')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draftTitle, setDraftTitle] = useState('')
  const needle = query.trim().toLowerCase()
  const isId = PASSAGE_ID_RE.test(query.trim())
  const shown = entries.filter(
    (c) =>
      (kind === 'all' || c.kind === kind) &&
      (!needle ||
        isId ||
        [c.title, ...c.turns.flatMap((turn) => [turn.prompt, turn.instruction ?? ''])]
          .join(' ')
          .toLowerCase()
          .includes(needle)),
  )
  const groups = groupConversations(shown)
  const dateFormat = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-DZ-u-nu-latn' : 'fr-FR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })

  const beginRename = (conv: Conversation) => {
    setEditingId(conv.id)
    setDraftTitle(conv.title)
  }

  const commitRename = () => {
    if (editingId && draftTitle.trim()) onRename(editingId, draftTitle)
    setEditingId(null)
  }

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
                {t.newChat}
              </button>
            </div>
          ) : shown.length === 0 ? (
            <p className="mt-12 text-center text-small text-fg-muted">{isId ? t.historyIdHint : t.historyNoMatch}</p>
          ) : (
            <div className="flex flex-col gap-5">
              {groups.map(({ group, items }) => (
                <section key={group} className="flex flex-col gap-2">
                  <h2 className="px-1 text-[12.5px] font-semibold text-fg-muted">{t.dateGroups[group]}</h2>
                  <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-bg-elevated/95 shadow-card">
                    {items.map((conv) => {
                      const Icon = KIND_ICONS[conv.kind]
                      const editing = editingId === conv.id
                      return (
                        <li key={conv.id} className="group/row flex items-center gap-2 transition-colors duration-150 hover:bg-bg-subtle">
                          {editing ? (
                            <form
                              onSubmit={(e) => {
                                e.preventDefault()
                                commitRename()
                              }}
                              className="flex min-h-14 flex-1 items-center gap-2 px-4 py-2"
                            >
                              <Icon size={18} strokeWidth={1.6} className="shrink-0 text-primary" />
                              <input
                                autoFocus
                                value={draftTitle}
                                onChange={(e) => setDraftTitle(e.target.value)}
                                onKeyDown={(e) => e.key === 'Escape' && setEditingId(null)}
                                onBlur={commitRename}
                                dir="auto"
                                className="min-w-0 flex-1 rounded-md border border-primary-border bg-bg px-2.5 py-1 text-body text-fg outline-none"
                              />
                              <button
                                type="submit"
                                aria-label={t.save}
                                onMouseDown={(e) => e.preventDefault()}
                                className="flex size-8 shrink-0 items-center justify-center rounded-lg text-primary hover:bg-bg-muted"
                              >
                                <Check size={16} strokeWidth={2} />
                              </button>
                            </form>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => onOpen(conv)}
                                className="flex min-h-14 min-w-0 flex-1 items-center gap-3 ps-4 pe-2 py-3 text-start active:bg-bg-muted"
                              >
                                <Icon size={18} strokeWidth={1.6} className="shrink-0 text-primary" />
                                <span className="min-w-0 flex-1">
                                  <span dir="auto" className="block truncate text-body font-medium ltr:text-left rtl:text-right">
                                    {conv.title}
                                  </span>
                                  <span className="block text-caption text-fg-muted">
                                    {t.historyKinds[conv.kind]} · {(conv.tree ? t.tree.scenarios(scenarioCount(conv.tree)) : t.messageCount(conv.turns.length))}
                                    <span className="md:hidden"> · {dateFormat.format(new Date(conv.updatedAt))}</span>
                                  </span>
                                </span>
                                <span className="hidden shrink-0 text-caption text-fg-muted md:inline">
                                  {dateFormat.format(new Date(conv.updatedAt))}
                                </span>
                              </button>
                              <div className="flex shrink-0 items-center gap-1 pe-3">
                                <button
                                  type="button"
                                  onClick={() => beginRename(conv)}
                                  aria-label={t.rename}
                                  title={t.rename}
                                  className="flex size-8 items-center justify-center rounded-lg text-fg-muted transition-colors hover:bg-bg-muted hover:text-fg"
                                >
                                  <Pencil size={15} strokeWidth={1.7} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDelete(conv.id)}
                                  aria-label={t.deleteChat}
                                  title={t.deleteChat}
                                  className="flex size-8 items-center justify-center rounded-lg text-fg-muted transition-colors hover:bg-bg-muted hover:text-danger"
                                >
                                  <Trash2 size={15} strokeWidth={1.7} />
                                </button>
                              </div>
                            </>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
