// The navigation around every screen. Desktop: a side bar that folds to a rail, with the modes,
// the recent tasks and the language switch. Phones: a top bar (menu, language), a floating bar
// with the three modes, and a drawer with the history.

import { FileCheck, History, MessageSquare, PanelLeft, Pencil, Search, SquarePen, TextAlignStart } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { PASSAGE_ID_RE } from '../api/types'
import { COPY, type Lang, type Mode } from '../i18n'
import type { HistoryEntry } from '../lib/history'
import { useIsWide } from '../lib/media'
import { Logo, Wordmark } from './ui'

const MODE_ICONS = { question: MessageSquare, document: FileCheck, brief: Pencil }
const MODES = Object.keys(MODE_ICONS) as Mode[]

/** FR | ع. `primary` in the navigation, `ink` inside the home composer. */
export function LangSwitch({
  lang,
  onToggle,
  tone = 'primary',
  shape = 'rounded',
  vertical = false,
}: {
  lang: Lang
  onToggle: () => void
  tone?: 'primary' | 'ink'
  shape?: 'rounded' | 'pill'
  vertical?: boolean
}) {
  const t = COPY[lang]
  const round = shape === 'pill' ? 'rounded-full' : tone === 'ink' ? 'rounded-[7px]' : 'rounded-[9px]'
  const size = tone === 'ink' ? 'h-[30px] w-9 text-[13px]' : 'h-9 w-11 text-[15px]'
  return (
    <div
      role="group"
      aria-label={t.switchLang}
      className={`flex shrink-0 gap-0.5 bg-bg-segment p-[3px] font-semibold ${vertical ? 'flex-col' : ''} ${
        shape === 'pill' ? 'rounded-full' : tone === 'ink' ? 'rounded-[9px]' : 'rounded-[12px]'
      }`}
    >
      {(['fr', 'ar'] as Lang[]).map((key) => {
        const on = lang === key
        return (
          <button
            key={key}
            type="button"
            lang={key}
            aria-pressed={on}
            onClick={() => !on && onToggle()}
            className={`flex items-center justify-center transition-colors duration-[120ms] ${size} ${round} ${
              on ? (tone === 'ink' ? 'bg-ink text-white' : 'bg-primary text-white') : 'text-fg-muted hover:text-fg'
            } ${key === 'ar' ? 'text-[1.15em]' : ''}`}
          >
            {key === 'fr' ? 'FR' : 'ع'}
          </button>
        )
      })}
    </div>
  )
}

function useDateFormat(lang: Lang) {
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-DZ-u-nu-latn' : 'fr-FR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/** The recent tasks, as the side bar and the drawer list them. */
function RecentList({
  entries,
  lang,
  activeResult,
  onOpen,
  roomy = false,
}: {
  entries: HistoryEntry[]
  lang: Lang
  activeResult: unknown
  onOpen: (entry: HistoryEntry) => void
  roomy?: boolean
}) {
  const t = COPY[lang]
  const dateFormat = useDateFormat(lang)
  return (
    <ul className="flex flex-col gap-0.5">
      {entries.map((entry) => {
        const Icon = MODE_ICONS[entry.kind]
        const outcome = entry.result.trace.outcome
        const active = entry.result === activeResult
        return (
          <li key={entry.id}>
            <button
              type="button"
              onClick={() => onOpen(entry)}
              aria-current={active ? 'page' : undefined}
              className={`flex w-full items-center gap-3 rounded-[10px] px-3 text-start ${roomy ? 'min-h-14 py-2' : 'min-h-12 py-1.5'} ${
                active ? 'bg-bg-active' : 'hover:bg-bg-muted active:bg-bg-muted'
              }`}
            >
              <Icon size={20} strokeWidth={1.5} className="shrink-0 text-fg-muted" />
              <span className="min-w-0 flex-1">
                <span dir="auto" className="block truncate text-[14.5px] font-medium ltr:text-left rtl:text-right">
                  {entry.title}
                </span>
                <span className="block truncate text-[12px] leading-[18px] text-fg-muted">
                  {t.historyKinds[entry.kind]} ·{' '}
                  {outcome === 'answered'
                    ? t.historyAnswered[entry.kind]
                    : outcome === 'refused'
                      ? t.refusedHeader
                      : t.fallbackHeader}{' '}
                  · {dateFormat.format(new Date(entry.createdAt))}
                </span>
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

export function Sidebar({
  lang,
  open,
  onToggleOpen,
  mode,
  showHistory,
  history,
  activeResult,
  onChooseMode,
  onOpenHistory,
  onOpenEntry,
  onToggleLang,
}: {
  lang: Lang
  open: boolean
  onToggleOpen: () => void
  mode: Mode
  showHistory: boolean
  history: HistoryEntry[]
  activeResult: unknown
  onChooseMode: (mode: Mode) => void
  onOpenHistory: () => void
  onOpenEntry: (entry: HistoryEntry) => void
  onToggleLang: () => void
}) {
  const t = COPY[lang]
  // Under 1024px the side bar stays a rail, so the page keeps its width.
  const wide = useIsWide()
  open = open && wide
  const toggle = !wide ? null : (
    <button
      type="button"
      onClick={onToggleOpen}
      aria-label={open ? t.collapseNav : t.expandNav}
      aria-expanded={open}
      title={open ? t.collapseNav : t.expandNav}
      className="flex size-10 shrink-0 items-center justify-center rounded-md text-fg-icon hover:bg-bg-muted"
    >
      <PanelLeft size={20} strokeWidth={1.6} className="rtl:-scale-x-100" />
    </button>
  )
  const item = (current: boolean) =>
    `flex items-center rounded-[10px] ${
      current ? 'bg-bg-active text-fg' : 'text-fg-muted hover:bg-bg-muted hover:text-fg'
    } ${open ? 'h-12 w-full gap-3 px-3.5 text-[16.5px] font-medium' : 'size-10 justify-center'}`

  return (
    <nav
      aria-label={t.menu}
      className={`hidden shrink-0 flex-col border-e border-border bg-bg-subtle md:flex ${
        open ? 'w-[296px] px-5 pt-6 pb-5' : 'w-16 items-center pt-4 pb-4'
      }`}
    >
      {open ? (
        <div className="flex h-10 items-center justify-between gap-2 ps-1.5">
          <Wordmark size={30} />
          {toggle}
        </div>
      ) : (
        <>
          <Logo />
          {toggle && <div className="mt-3">{toggle}</div>}
        </>
      )}

      <div className={`flex flex-col gap-1 ${open ? 'mt-8' : 'mt-4 items-center'}`}>
        {MODES.map((key) => {
          const Icon = MODE_ICONS[key]
          const current = !showHistory && mode === key
          return (
            <button
              key={key}
              type="button"
              onClick={() => onChooseMode(key)}
              aria-current={current ? 'page' : undefined}
              aria-label={open ? undefined : t.modeTitles[key]}
              title={open ? undefined : t.modeTitles[key]}
              className={item(current)}
            >
              <Icon size={20} strokeWidth={1.6} className="shrink-0" />
              {open && t.modes[key]}
            </button>
          )
        })}
      </div>

      <div className={`flex min-h-0 flex-1 flex-col gap-1 ${open ? 'mt-7' : 'mt-1 items-center'}`}>
        <button
          type="button"
          onClick={onOpenHistory}
          aria-current={showHistory ? 'page' : undefined}
          aria-label={open ? undefined : t.history}
          title={open ? undefined : t.history}
          className={`${item(showHistory)} shrink-0`}
        >
          <History size={20} strokeWidth={1.6} className="shrink-0" />
          {open && t.history}
        </button>
        {open && history.length > 0 && (
          <div className="-mx-1 min-h-0 overflow-y-auto px-1">
            <RecentList entries={history} lang={lang} activeResult={activeResult} onOpen={onOpenEntry} />
          </div>
        )}
      </div>

      <div className={`flex pt-4 ${open ? '' : 'justify-center'}`}>
        <LangSwitch lang={lang} onToggle={onToggleLang} vertical={!open} />
      </div>
    </nav>
  )
}

export function MobileHeader({
  lang,
  title,
  onOpenMenu,
  onToggleLang,
}: {
  lang: Lang
  title: string
  onOpenMenu: () => void
  onToggleLang: () => void
}) {
  const t = COPY[lang]
  return (
    <header className="flex h-16 shrink-0 items-center gap-3 bg-bg px-4 md:hidden">
      <button
        type="button"
        onClick={onOpenMenu}
        aria-label={t.openMenu}
        aria-haspopup="dialog"
        className="flex size-11 shrink-0 items-center justify-center rounded-full bg-bg-segment text-fg active:bg-bg-active"
      >
        <TextAlignStart size={20} strokeWidth={1.8} />
      </button>
      <span className="min-w-0 flex-1 truncate text-center text-[15px] font-medium">{title}</span>
      <LangSwitch lang={lang} onToggle={onToggleLang} shape="pill" />
    </header>
  )
}

export function MobileNav({
  lang,
  mode,
  showHistory,
  onChooseMode,
}: {
  lang: Lang
  mode: Mode
  showHistory: boolean
  onChooseMode: (mode: Mode) => void
}) {
  const t = COPY[lang]
  return (
    <nav aria-label={t.modeGroup} className="shrink-0 px-4 pt-1 pb-[max(12px,env(safe-area-inset-bottom))] md:hidden">
      <div className="grid grid-cols-3 gap-1 rounded-full bg-bg-subtle p-1.5 shadow-[0_0_0_1px_var(--color-bg-muted)]">
        {MODES.map((key) => {
          const Icon = MODE_ICONS[key]
          const current = !showHistory && mode === key
          return (
            <button
              key={key}
              type="button"
              onClick={() => onChooseMode(key)}
              aria-current={current ? 'page' : undefined}
              className={`flex h-[52px] flex-col items-center justify-center gap-0.5 rounded-full text-[12.5px] ${
                current ? 'bg-primary-tint font-semibold text-primary' : 'font-medium text-fg-muted active:bg-bg-muted'
              }`}
            >
              <Icon size={21} strokeWidth={1.6} />
              {t.modes[key]}
            </button>
          )
        })}
      </div>
    </nav>
  )
}

/** The phone history: recent tasks, a search over them, and a new task. */
export function HistoryDrawer({
  lang,
  history,
  activeResult,
  onOpenEntry,
  onOpenHistory,
  onOpenPassage,
  onNewTask,
  onClose,
}: {
  lang: Lang
  history: HistoryEntry[]
  activeResult: unknown
  onOpenEntry: (entry: HistoryEntry) => void
  onOpenHistory: () => void
  onOpenPassage: (passageId: string) => void
  onNewTask: () => void
  onClose: () => void
}) {
  const t = COPY[lang]
  const [query, setQuery] = useState('')
  const panel = useRef<HTMLDivElement>(null)
  const needle = query.trim().toLowerCase()
  // A pasted passage ID opens the passage, as in the history page.
  const isId = PASSAGE_ID_RE.test(query.trim())
  const shown =
    needle && !isId
      ? history.filter((e) => `${e.title} ${e.instruction ?? ''}`.toLowerCase().includes(needle))
      : history

  useEffect(() => {
    panel.current?.focus()
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const then = (action: () => void) => () => {
    action()
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 md:hidden">
      <div
        aria-hidden
        onClick={onClose}
        className="absolute inset-0 animate-[fade_200ms_ease-out] bg-[rgb(26_28_27/0.42)]"
      />
      <div
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={t.menu}
        className="absolute inset-y-0 start-0 flex w-[min(300px,82vw)] flex-col rounded-e-[28px] bg-bg pt-[max(32px,env(safe-area-inset-top))] pb-[max(20px,env(safe-area-inset-bottom))] outline-none ltr:animate-[drawer-ltr_260ms_var(--ease-atelier)] rtl:animate-[drawer-rtl_260ms_var(--ease-atelier)]"
      >
        <div className="px-6">
          <Wordmark size={30} />
        </div>
        <button
          type="button"
          onClick={then(onOpenHistory)}
          className="mx-6 mt-9 mb-2 self-start text-[15px] font-semibold text-fg-muted/70 hover:text-fg"
        >
          {t.history}
        </button>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3">
          {history.length === 0 ? (
            <p className="px-3 text-small text-fg-muted">{t.historyEmptyBody}</p>
          ) : shown.length === 0 ? (
            <p className="px-3 text-small text-fg-muted">{t.historyNoMatch}</p>
          ) : (
            <RecentList
              entries={shown}
              lang={lang}
              activeResult={activeResult}
              onOpen={(entry) => then(() => onOpenEntry(entry))()}
              roomy
            />
          )}
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            if (isId) then(() => onOpenPassage(query.trim()))()
          }}
          className="flex items-center gap-2 px-4 pt-3"
        >
          <label className="flex h-12 min-w-0 flex-1 items-center gap-2.5 rounded-[14px] border border-border bg-bg-subtle px-3.5 focus-within:border-border-strong">
            <Search size={20} strokeWidth={1.6} className="shrink-0 text-fg-muted" />
            <span className="sr-only">{t.historySearchLabel}</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              dir={isId ? 'ltr' : query ? 'auto' : undefined}
              enterKeyHint={isId ? 'go' : 'search'}
              placeholder={t.search}
              className="min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-fg-muted"
            />
            {isId && (
              <button type="submit" className="shrink-0 text-small font-medium text-primary">
                {t.open}
              </button>
            )}
          </label>
          <button
            type="button"
            onClick={then(onNewTask)}
            aria-label={t.newTask}
            title={t.newTask}
            className="flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-primary text-white active:bg-primary-hover"
          >
            <SquarePen size={20} strokeWidth={1.7} />
          </button>
        </form>
      </div>
    </div>
  )
}
