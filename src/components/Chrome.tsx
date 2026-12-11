// The navigation around every screen. Desktop: a side bar that folds to a rail, with the modes,
// the recent tasks and the language switch. Phones: a top bar (menu, language), a floating bar
// with the three modes, and a drawer with the history.

import { FileCheck, History, MessageSquare, PanelLeft, Pencil, Search, SquarePen, TextAlignStart } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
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

/** Collapsed, the panel slides back so only its first 64px show (the rail); its content slides the
 * other way by the same amount, so icons stay put and the edge alone moves. Transforms only. */
const RAIL_SHIFT = 'ltr:-translate-x-[232px] rtl:translate-x-[232px]'
const RAIL_COUNTER = 'ltr:translate-x-[232px] rtl:-translate-x-[232px]'
const EASE = 'duration-300 ease-[var(--ease-atelier)]'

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
  // Under 1024px the side bar stays a rail, so the page keeps its width; it still opens on hover.
  const wide = useIsWide()
  const pinned = open && wide
  // Folded, it opens over the page on hover (after a short pause, so passing the pointer by does
  // not open it) and while the keyboard is inside it.
  const [peek, setPeek] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const peekLater = (next: boolean, delay: number) => {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setPeek(next), delay)
  }
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const expanded = pinned || peek
  const floating = peek && !pinned

  const item = (current: boolean) =>
    `group relative flex h-12 w-full shrink-0 items-center gap-3 px-2.5 text-[16px] font-medium transition-colors duration-150 ${
      current ? 'text-fg' : 'text-fg-muted hover:text-fg'
    }`
  // The row's surface; folded, a clip keeps only a 40px tile around the icon.
  const surface = (current: boolean) =>
    `absolute inset-0 rounded-[10px] transition-[clip-path,background-color] ${EASE} ${
      current ? 'bg-bg-active' : 'group-hover:bg-bg-muted'
    } ${
      expanded
        ? '[clip-path:inset(0_round_10px)]'
        : 'ltr:[clip-path:inset(0_calc(100%_-_40px)_0_0_round_10px)] rtl:[clip-path:inset(0_0_0_calc(100%_-_40px)_round_10px)]'
    }`
  const label = `relative truncate transition-opacity duration-200 ${expanded ? 'opacity-100' : 'opacity-0'}`

  return (
    <div className={`relative hidden shrink-0 transition-[width] md:block ${EASE} ${pinned ? 'w-[296px]' : 'w-16'}`}>
      <nav
        aria-label={t.menu}
        onMouseEnter={() => peekLater(true, 140)}
        onMouseLeave={() => peekLater(false, 200)}
        onFocus={(event) => {
          if (!event.target.matches(':focus-visible')) return
          window.clearTimeout(timer.current)
          setPeek(true)
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) peekLater(false, 0)
        }}
        onKeyDown={(event) => event.key === 'Escape' && setPeek(false)}
        className={`absolute inset-y-0 start-0 z-40 w-[296px] overflow-hidden border-e border-border bg-bg-subtle transition-[translate,box-shadow] ${EASE} ${
          expanded ? 'translate-x-0' : RAIL_SHIFT
        } ${floating ? 'shadow-pop' : 'shadow-none'}`}
      >
        <div
          className={`flex h-full w-[296px] flex-col px-3 pt-5 pb-5 transition-transform ${EASE} ${
            expanded ? 'translate-x-0' : RAIL_COUNTER
          }`}
        >
          <div className="relative h-10 shrink-0">
            {/* Left to right, the mark stays and the letters fade; right to left, the mark sits at the
                far end of the name, so the lone mark takes over in the rail */}
            <span
              className={`absolute top-0 start-0 transition-opacity duration-200 ltr:-ms-0.5 ${expanded ? '' : 'rtl:opacity-0'}`}
            >
              <Wordmark height={40} collapsed={!expanded} />
            </span>
            <span
              aria-hidden
              className={`absolute top-1.5 start-1.5 hidden transition-opacity duration-200 rtl:block ${expanded ? 'opacity-0' : ''}`}
            >
              <Logo />
            </span>
            {wide && (
              <button
                type="button"
                onClick={onToggleOpen}
                inert={!expanded}
                aria-label={pinned ? t.collapseNav : t.expandNav}
                aria-expanded={pinned}
                title={pinned ? t.collapseNav : t.expandNav}
                className={`absolute top-0 end-0 flex size-10 items-center justify-center rounded-md text-fg-icon transition-[opacity,background-color] duration-200 hover:bg-bg-muted ${
                  expanded ? 'opacity-100' : 'opacity-0'
                }`}
              >
                <PanelLeft size={20} strokeWidth={1.6} className="rtl:-scale-x-100" />
              </button>
            )}
          </div>

          <div className="mt-8 flex flex-col gap-2">
            {MODES.map((key) => {
              const Icon = MODE_ICONS[key]
              const current = !showHistory && mode === key
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onChooseMode(key)}
                  aria-current={current ? 'page' : undefined}
                  title={expanded ? undefined : t.modeTitles[key]}
                  className={item(current)}
                >
                  <span aria-hidden className={surface(current)} />
                  <Icon size={20} strokeWidth={1.6} className="relative shrink-0" />
                  <span className={label}>{t.modes[key]}</span>
                </button>
              )
            })}
          </div>

          <div className="mt-6 flex min-h-0 flex-1 flex-col gap-1">
            <button
              type="button"
              onClick={onOpenHistory}
              aria-current={showHistory ? 'page' : undefined}
              title={expanded ? undefined : t.history}
              className={item(showHistory)}
            >
              <span aria-hidden className={surface(showHistory)} />
              <History size={20} strokeWidth={1.6} className="relative shrink-0" />
              <span className={label}>{t.history}</span>
            </button>
            {history.length > 0 && (
              <div
                inert={!expanded}
                className={`min-h-0 overflow-y-auto transition-opacity duration-200 ${expanded ? 'opacity-100' : 'opacity-0'}`}
              >
                <RecentList entries={history} lang={lang} activeResult={activeResult} onOpen={onOpenEntry} />
              </div>
            )}
          </div>

          {/* Open, the switch lies along the bottom; in the rail it stands up, centred on the icons */}
          <div className="relative mt-4 h-20 shrink-0">
            <div
              inert={!expanded}
              className={`absolute bottom-0 start-0 transition-opacity duration-200 ${expanded ? 'opacity-100' : 'opacity-0'}`}
            >
              <LangSwitch lang={lang} onToggle={onToggleLang} />
            </div>
            <div
              inert={expanded}
              className={`absolute bottom-0 -start-[5px] transition-opacity duration-200 ${expanded ? 'opacity-0' : 'opacity-100'}`}
            >
              <LangSwitch lang={lang} onToggle={onToggleLang} vertical />
            </div>
          </div>
        </div>
      </nav>
    </div>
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
  const index = showHistory ? -1 : MODES.indexOf(mode)
  // On the history page no mode is current: the pill fades where it was instead of jumping.
  const [last, setLast] = useState(Math.max(index, 0))
  if (index >= 0 && index !== last) setLast(index)
  const step = (lang === 'ar' ? -100 : 100) * last
  return (
    <nav aria-label={t.modeGroup} className="shrink-0 px-4 pt-1 pb-[max(12px,env(safe-area-inset-bottom))] md:hidden">
      <div className="relative grid grid-cols-3 rounded-full bg-bg-subtle p-1.5 shadow-[0_0_0_1px_var(--color-bg-muted)]">
        <span
          aria-hidden
          style={{ transform: `translateX(${step}%)` }}
          className={`absolute inset-y-1.5 start-1.5 w-[calc((100%_-_12px)/3)] rounded-full bg-primary-tint transition-[transform,opacity] duration-[380ms] ease-[var(--ease-atelier)] ${
            index >= 0 ? 'opacity-100' : 'opacity-0'
          }`}
        />
        {MODES.map((key) => {
          const Icon = MODE_ICONS[key]
          const current = index === MODES.indexOf(key)
          return (
            <button
              key={key}
              type="button"
              onClick={() => onChooseMode(key)}
              aria-current={current ? 'page' : undefined}
              className={`relative flex h-[52px] flex-col items-center justify-center gap-0.5 rounded-full text-[12px] font-medium transition-[color,scale] duration-200 active:scale-[0.96] ${
                current ? 'text-primary' : 'text-fg-muted'
              }`}
            >
              <Icon
                size={22}
                strokeWidth={current ? 1.9 : 1.6}
                className={`transition-transform duration-300 ease-[var(--ease-atelier)] ${current ? '-translate-y-px' : ''}`}
              />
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

  // Closing plays the slide out first, then unmounts.
  const [leaving, setLeaving] = useState(false)
  const close = useCallback(() => {
    setLeaving(true)
    window.setTimeout(onClose, 200)
  }, [onClose])

  useEffect(() => {
    panel.current?.focus()
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [close])

  // Moving to another screen happens at once, behind the drawer as it leaves.
  const then = (action: () => void) => () => {
    action()
    close()
  }

  return (
    <div className="fixed inset-0 z-50 md:hidden">
      <div
        aria-hidden
        onClick={close}
        className={`absolute inset-0 bg-[rgb(26_28_27/0.42)] ${
          leaving ? 'animate-[fade-out_200ms_ease-in_forwards]' : 'animate-[fade_220ms_ease-out]'
        }`}
      />
      <div
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={t.menu}
        className={`absolute inset-y-0 start-0 flex w-[min(300px,82vw)] flex-col rounded-e-[28px] bg-bg pt-[max(32px,env(safe-area-inset-top))] pb-[max(20px,env(safe-area-inset-bottom))] outline-none ${
          leaving
            ? 'ltr:animate-[drawer-ltr-out_200ms_ease-in_forwards] rtl:animate-[drawer-rtl-out_200ms_ease-in_forwards]'
            : 'ltr:animate-[drawer-ltr_320ms_var(--ease-atelier)] rtl:animate-[drawer-rtl_320ms_var(--ease-atelier)]'
        }`}
      >
        <div className="px-6">
          <Wordmark height={40} />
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
