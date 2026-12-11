// The navigation around every screen. Desktop: a side bar that smoothly collapses to a rail,
// with modes, recent tasks, language switch, and theme toggle. Tablet: rail + overlay drawer.
// Phones: a top bar (menu, theme, language), a floating bottom bar, and a slide-over drawer.

import {
  FileCheck,
  History,
  MessageSquare,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Search,
  SquarePen,
  Sun,
  TextAlignStart,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { PASSAGE_ID_RE } from '../api/types'
import { COPY, type Lang, type Mode } from '../i18n'
import type { HistoryEntry } from '../lib/history'
import { useIsWide } from '../lib/media'
import type { Theme } from '../lib/theme'
import { Logo, Wordmark } from './ui'

const MODE_ICONS = { question: MessageSquare, document: FileCheck, brief: Pencil }
const MODES = Object.keys(MODE_ICONS) as Mode[]

/** Unified FR | ع switch using the primary green design system across sidebar, composer, and mobile header. */
export function LangSwitch({
  lang,
  onToggle,
  size = 'md',
  shape = 'rounded',
  vertical = false,
}: {
  lang: Lang
  onToggle: () => void
  size?: 'sm' | 'md'
  shape?: 'rounded' | 'pill'
  vertical?: boolean
}) {
  const t = COPY[lang]
  const pill = shape === 'pill'
  const trackRadius = pill ? 'rounded-full' : size === 'sm' ? 'rounded-[9px]' : 'rounded-[11px]'
  const itemRadius = pill ? 'rounded-full' : size === 'sm' ? 'rounded-[6px]' : 'rounded-[8px]'
  const itemSize =
    size === 'sm'
      ? 'h-7 min-w-8 px-2 text-[12.5px]'
      : vertical
        ? 'h-8 w-9 text-[13.5px]'
        : 'h-8 min-w-10 px-2.5 text-[13.5px]'

  return (
    <div
      role="group"
      aria-label={t.switchLang}
      className={`inline-flex shrink-0 gap-0.5 border border-border bg-bg-segment p-[3px] font-semibold ${
        vertical ? 'flex-col' : ''
      } ${trackRadius}`}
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
            className={`flex items-center justify-center transition-colors duration-150 ${itemSize} ${itemRadius} ${
              on
                ? 'bg-primary-bg text-on-primary shadow-xs'
                : 'text-fg-muted hover:bg-bg-muted/70 hover:text-fg'
            } ${key === 'ar' ? 'text-[1.12em]' : ''}`}
          >
            {key === 'fr' ? 'FR' : 'ع'}
          </button>
        )
      })}
    </div>
  )
}

/** Light / dark mode toggle button with consistent styling. */
export function ThemeToggle({
  theme,
  onToggle,
  lang,
  shape = 'rounded',
}: {
  theme: Theme
  onToggle: () => void
  lang: Lang
  shape?: 'rounded' | 'pill'
}) {
  const t = COPY[lang]
  const label = theme === 'dark' ? t.lightMode : t.darkMode
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={label}
      title={label}
      className={`flex shrink-0 items-center justify-center border border-border bg-bg-elevated/80 text-fg-icon transition-colors duration-150 hover:border-border-strong hover:bg-bg-muted hover:text-fg active:scale-[0.97] ${
        shape === 'pill' ? 'size-10 rounded-full' : 'size-9 rounded-[10px]'
      }`}
    >
      {theme === 'dark' ? <Sun size={17} strokeWidth={1.7} /> : <Moon size={17} strokeWidth={1.7} />}
    </button>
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
              className={`flex w-full items-center gap-2.5 rounded-[10px] px-2.5 text-start transition-colors duration-150 ${
                roomy ? 'min-h-14 py-2' : 'min-h-11 py-1.5'
              } ${
                active
                  ? 'bg-primary-tint text-fg'
                  : 'text-fg hover:bg-bg-muted active:bg-bg-active'
              }`}
            >
              <Icon
                size={18}
                strokeWidth={1.6}
                className={`shrink-0 ${active ? 'text-primary' : 'text-fg-muted'}`}
              />
              <span className="min-w-0 flex-1">
                <span dir="auto" className="block truncate text-[14px] font-medium ltr:text-left rtl:text-right">
                  {entry.title}
                </span>
                <span className="block truncate text-[12px] leading-[17px] text-fg-muted">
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
  theme,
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
  onToggleTheme,
}: {
  lang: Lang
  theme: Theme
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
  onToggleTheme: () => void
}) {
  const t = COPY[lang]
  const wide = useIsWide()
  // On tablets (md..lg), open state floats as an overlay drawer so main content keeps full width.
  const [tabletOpen, setTabletOpen] = useState(false)
  const expanded = wide ? open : tabletOpen
  const overlay = !wide && tabletOpen

  const handleToggle = () => {
    if (wide) onToggleOpen()
    else setTabletOpen((v) => !v)
  }

  const closeOverlay = useCallback(() => {
    if (!wide) setTabletOpen(false)
  }, [wide])

  useEffect(() => {
    if (!overlay) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setTabletOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [overlay])

  const navItemClass = (current: boolean) =>
    `group relative flex h-10 w-full shrink-0 items-center rounded-[10px] text-[14.5px] font-medium transition-colors duration-150 ${
      expanded ? 'gap-3 px-3 justify-start' : 'justify-center px-0'
    } ${
      current
        ? 'bg-primary-tint text-primary'
        : 'text-fg-muted hover:bg-bg-muted hover:text-fg'
    }`

  return (
    <>
      {overlay && (
        <div
          aria-hidden
          onClick={closeOverlay}
          className="fixed inset-0 z-30 hidden bg-scrim animate-[fade_180ms_ease-out] md:block lg:hidden"
        />
      )}
      <div
        className={`relative hidden shrink-0 transition-[width] duration-250 ease-[var(--ease-atelier)] md:block ${
          wide && open ? 'w-[264px]' : 'w-16'
        }`}
      >
        <nav
          aria-label={t.menu}
          className={`flex h-full flex-col overflow-hidden border-e border-border bg-bg-subtle transition-[width,box-shadow] duration-250 ease-[var(--ease-atelier)] ${
            overlay ? 'fixed inset-y-0 start-0 z-40 w-[264px] shadow-pop' : 'w-full'
          }`}
        >
          {/* Top bar: Wordmark/Logo + explicit toggle button always visible */}
          <div
            className={`flex shrink-0 items-center pt-4 pb-2 ${
              expanded ? 'justify-between px-3.5' : 'flex-col gap-2.5 px-2'
            }`}
          >
            {expanded ? (
              <Wordmark height={34} />
            ) : (
              <div className="flex size-10 items-center justify-center">
                <Logo size={26} />
              </div>
            )}
            <button
              type="button"
              onClick={handleToggle}
              aria-label={expanded ? t.collapseNav : t.expandNav}
              aria-expanded={expanded}
              title={expanded ? t.collapseNav : t.expandNav}
              className="flex size-9 shrink-0 items-center justify-center rounded-[10px] text-fg-icon transition-colors duration-150 hover:bg-bg-muted hover:text-fg active:scale-[0.96]"
            >
              {expanded ? (
                <PanelLeftClose size={19} strokeWidth={1.6} className="rtl:-scale-x-100" />
              ) : (
                <PanelLeftOpen size={19} strokeWidth={1.6} className="rtl:-scale-x-100" />
              )}
            </button>
          </div>

          {/* Primary mode navigation */}
          <div className={`mt-4 flex flex-col gap-1 ${expanded ? 'px-3' : 'px-2.5'}`}>
            {MODES.map((key) => {
              const Icon = MODE_ICONS[key]
              const current = !showHistory && mode === key
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    onChooseMode(key)
                    closeOverlay()
                  }}
                  aria-current={current ? 'page' : undefined}
                  title={expanded ? undefined : t.modeTitles[key]}
                  className={navItemClass(current)}
                >
                  <Icon size={19} strokeWidth={current ? 1.9 : 1.6} className="shrink-0" />
                  {expanded && <span className="truncate">{t.modes[key]}</span>}
                </button>
              )
            })}
          </div>

          {/* History section + scrollable recent list */}
          <div className={`mt-4 flex min-h-0 flex-1 flex-col gap-1.5 border-t border-border/70 pt-4 ${expanded ? 'px-3' : 'px-2.5'}`}>
            <button
              type="button"
              onClick={() => {
                onOpenHistory()
                closeOverlay()
              }}
              aria-current={showHistory ? 'page' : undefined}
              title={expanded ? undefined : t.history}
              className={navItemClass(showHistory)}
            >
              <History size={19} strokeWidth={showHistory ? 1.9 : 1.6} className="shrink-0" />
              {expanded && <span className="truncate">{t.history}</span>}
            </button>

            {expanded && history.length > 0 && (
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pt-1">
                <RecentList
                  entries={history}
                  lang={lang}
                  activeResult={activeResult}
                  onOpen={(entry) => {
                    onOpenEntry(entry)
                    closeOverlay()
                  }}
                />
              </div>
            )}
          </div>

          {/* Footer controls: LangSwitch + ThemeToggle */}
          <div
            className={`mt-auto shrink-0 border-t border-border/70 py-3 ${
              expanded ? 'flex items-center justify-between gap-2 px-3.5' : 'flex flex-col items-center gap-2 px-2'
            }`}
          >
            <LangSwitch lang={lang} onToggle={onToggleLang} vertical={!expanded} />
            <ThemeToggle theme={theme} onToggle={onToggleTheme} lang={lang} />
          </div>
        </nav>
      </div>
    </>
  )
}

export function MobileHeader({
  lang,
  theme,
  title,
  onOpenMenu,
  onToggleLang,
  onToggleTheme,
}: {
  lang: Lang
  theme: Theme
  title: string
  onOpenMenu: () => void
  onToggleLang: () => void
  onToggleTheme: () => void
}) {
  const t = COPY[lang]
  return (
    <header className="flex h-15 shrink-0 items-center gap-2.5 border-b border-border/70 bg-bg/90 px-3.5 backdrop-blur-sm md:hidden">
      <button
        type="button"
        onClick={onOpenMenu}
        aria-label={t.openMenu}
        aria-haspopup="dialog"
        className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border bg-bg-subtle text-fg transition-colors active:bg-bg-active"
      >
        <TextAlignStart size={19} strokeWidth={1.8} />
      </button>
      <span className="min-w-0 flex-1 truncate text-center text-[15px] font-medium">{title}</span>
      <ThemeToggle theme={theme} onToggle={onToggleTheme} lang={lang} shape="pill" />
      <LangSwitch lang={lang} onToggle={onToggleLang} shape="pill" size="sm" />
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
    <nav aria-label={t.modeGroup} className="shrink-0 bg-bg/90 px-4 pt-1.5 pb-[max(12px,env(safe-area-inset-bottom))] backdrop-blur-sm md:hidden">
      <div className="relative grid grid-cols-3 rounded-full border border-border bg-bg-subtle p-1">
        <span
          aria-hidden
          style={{ transform: `translateX(${step}%)` }}
          className={`absolute inset-y-1 start-1 w-[calc((100%_-_8px)/3)] rounded-full bg-primary-tint transition-[transform,opacity] duration-300 ease-[var(--ease-atelier)] ${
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
              className={`relative flex h-12 flex-col items-center justify-center gap-0.5 rounded-full text-[12px] font-medium transition-[color,scale] duration-200 active:scale-[0.96] ${
                current ? 'text-primary' : 'text-fg-muted'
              }`}
            >
              <Icon
                size={20}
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

/** The phone drawer: modes, recent tasks, search over them, theme switch, and new task. */
export function HistoryDrawer({
  lang,
  theme,
  mode,
  showHistory,
  history,
  activeResult,
  onChooseMode,
  onOpenEntry,
  onOpenHistory,
  onOpenPassage,
  onNewTask,
  onToggleTheme,
  onClose,
}: {
  lang: Lang
  theme: Theme
  mode: Mode
  showHistory: boolean
  history: HistoryEntry[]
  activeResult: unknown
  onChooseMode: (mode: Mode) => void
  onOpenEntry: (entry: HistoryEntry) => void
  onOpenHistory: () => void
  onOpenPassage: (passageId: string) => void
  onNewTask: () => void
  onToggleTheme: () => void
  onClose: () => void
}) {
  const t = COPY[lang]
  const [query, setQuery] = useState('')
  const panel = useRef<HTMLDivElement>(null)
  const needle = query.trim().toLowerCase()
  const isId = PASSAGE_ID_RE.test(query.trim())
  const shown =
    needle && !isId
      ? history.filter((e) => `${e.title} ${e.instruction ?? ''}`.toLowerCase().includes(needle))
      : history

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

  const then = (action: () => void) => () => {
    action()
    close()
  }

  return (
    <div className="fixed inset-0 z-50 md:hidden">
      <div
        aria-hidden
        onClick={close}
        className={`absolute inset-0 bg-scrim ${
          leaving ? 'animate-[fade-out_200ms_ease-in_forwards]' : 'animate-[fade_220ms_ease-out]'
        }`}
      />
      <div
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={t.menu}
        className={`absolute inset-y-0 start-0 flex w-[min(308px,85vw)] flex-col rounded-e-2xl border-e border-border bg-bg-subtle pt-[max(20px,env(safe-area-inset-top))] pb-[max(18px,env(safe-area-inset-bottom))] shadow-pop outline-none ${
          leaving
            ? 'ltr:animate-[drawer-ltr-out_200ms_ease-in_forwards] rtl:animate-[drawer-rtl-out_200ms_ease-in_forwards]'
            : 'ltr:animate-[drawer-ltr_300ms_var(--ease-atelier)] rtl:animate-[drawer-rtl_300ms_var(--ease-atelier)]'
        }`}
      >
        <div className="flex items-center justify-between gap-2 px-4 pb-3">
          <Wordmark height={34} />
          <div className="flex items-center gap-1.5">
            <ThemeToggle theme={theme} onToggle={onToggleTheme} lang={lang} />
            <button
              type="button"
              onClick={close}
              aria-label={t.closePanel}
              className="flex size-9 items-center justify-center rounded-[10px] text-fg-icon hover:bg-bg-muted hover:text-fg"
            >
              <X size={19} strokeWidth={1.7} />
            </button>
          </div>
        </div>

        {/* Mode shortcuts inside drawer */}
        <div className="flex flex-col gap-1 border-b border-border/70 px-3 pb-3">
          {MODES.map((key) => {
            const Icon = MODE_ICONS[key]
            const current = !showHistory && mode === key
            return (
              <button
                key={key}
                type="button"
                onClick={then(() => onChooseMode(key))}
                aria-current={current ? 'page' : undefined}
                className={`flex h-10 items-center gap-3 rounded-[10px] px-3 text-start text-[14.5px] font-medium transition-colors ${
                  current ? 'bg-primary-tint text-primary' : 'text-fg-muted hover:bg-bg-muted hover:text-fg'
                }`}
              >
                <Icon size={18} strokeWidth={current ? 1.9 : 1.6} className="shrink-0" />
                <span>{t.modes[key]}</span>
              </button>
            )
          })}
        </div>

        <button
          type="button"
          onClick={then(onOpenHistory)}
          className="mx-4 mt-4 mb-2 self-start text-[13.5px] font-semibold text-fg-muted hover:text-fg"
        >
          {t.history}
        </button>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3">
          {history.length === 0 ? (
            <p className="px-2 text-small text-fg-muted">{t.historyEmptyBody}</p>
          ) : shown.length === 0 ? (
            <p className="px-2 text-small text-fg-muted">{t.historyNoMatch}</p>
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
          className="flex items-center gap-2 border-t border-border/70 px-3.5 pt-3"
        >
          <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-[12px] border border-border bg-bg-elevated px-3 focus-within:border-primary-border">
            <Search size={18} strokeWidth={1.6} className="shrink-0 text-fg-muted" />
            <span className="sr-only">{t.historySearchLabel}</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              dir={isId ? 'ltr' : query ? 'auto' : undefined}
              enterKeyHint={isId ? 'go' : 'search'}
              placeholder={t.search}
              className="min-w-0 flex-1 bg-transparent text-[15px] text-fg outline-none placeholder:text-fg-muted"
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
            className="flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-primary-bg text-on-primary transition-colors hover:bg-primary-bg-hover active:scale-[0.97]"
          >
            <SquarePen size={19} strokeWidth={1.7} />
          </button>
        </form>
      </div>
    </div>
  )
}
