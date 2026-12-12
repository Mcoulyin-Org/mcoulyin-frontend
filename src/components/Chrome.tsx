// The navigation around every screen. Desktop: a side bar that smoothly collapses to a rail,
// with modes, recent tasks, language switch, and theme toggle. Tablet: rail + overlay drawer.
// Phones: a top bar (menu, theme, language), a floating bottom bar, and a slide-over drawer.

import {
  Check,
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
  Trash2,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { PASSAGE_ID_RE } from '../api/types'
import { COPY, type Lang, type Mode } from '../i18n'
import { groupConversations, type Conversation } from '../lib/history'
import { useIsWide } from '../lib/media'
import type { Theme, ThemeToggleOrigin } from '../lib/theme'
import { Logo, Wordmark } from './ui'
import { scenarioCount } from '../lib/tree'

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

/** Light / dark mode toggle button with smooth icon morph and circular reveal origin. */
export function ThemeToggle({
  theme,
  onToggle,
  lang,
  shape = 'rounded',
}: {
  theme: Theme
  onToggle: (origin?: ThemeToggleOrigin) => void
  lang: Lang
  shape?: 'rounded' | 'pill'
}) {
  const t = COPY[lang]
  const dark = theme === 'dark'
  const label = dark ? t.lightMode : t.darkMode
  return (
    <button
      type="button"
      onClick={(event) => {
        const rect = event.currentTarget.getBoundingClientRect()
        onToggle({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 })
      }}
      aria-label={label}
      title={label}
      className={`flex shrink-0 items-center justify-center border border-border bg-bg-elevated/80 text-fg-icon transition-colors duration-150 hover:border-border-strong hover:bg-bg-muted hover:text-fg active:scale-[0.92] ${
        shape === 'pill' ? 'size-10 rounded-full' : 'size-9 rounded-[10px]'
      }`}
    >
      <span className="relative flex size-[17px] items-center justify-center">
        <Sun
          size={17}
          strokeWidth={1.7}
          className={`absolute transition-[transform,opacity] duration-300 ease-[var(--ease-atelier)] ${
            dark ? 'rotate-0 scale-100 opacity-100' : 'rotate-90 scale-0 opacity-0'
          }`}
        />
        <Moon
          size={17}
          strokeWidth={1.7}
          className={`absolute transition-[transform,opacity] duration-300 ease-[var(--ease-atelier)] ${
            dark ? '-rotate-90 scale-0 opacity-0' : 'rotate-0 scale-100 opacity-100'
          }`}
        />
      </span>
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

/** Recent conversations grouped by date, with inline rename and delete (Claude / ChatGPT style). */
function RecentList({
  entries,
  lang,
  activeChatId,
  onOpen,
  onRename,
  onDelete,
  roomy = false,
}: {
  entries: Conversation[]
  lang: Lang
  activeChatId: string | null
  onOpen: (conv: Conversation) => void
  onRename: (chatId: string, title: string) => void
  onDelete: (chatId: string) => void
  roomy?: boolean
}) {
  const t = COPY[lang]
  const dateFormat = useDateFormat(lang)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draftTitle, setDraftTitle] = useState('')
  const groups = groupConversations(entries)

  const beginRename = (conv: Conversation) => {
    setEditingId(conv.id)
    setDraftTitle(conv.title)
  }

  const commitRename = () => {
    if (editingId && draftTitle.trim()) onRename(editingId, draftTitle)
    setEditingId(null)
  }

  return (
    <div className="flex flex-col gap-3">
      {groups.map(({ group, items }) => (
        <div key={group} className="flex flex-col gap-0.5">
          <div className="px-2.5 pt-1 pb-0.5 text-[11.5px] font-semibold tracking-wide text-fg-muted">
            {t.dateGroups[group]}
          </div>
          <ul className="flex flex-col gap-0.5">
            {items.map((conv) => {
              const Icon = MODE_ICONS[conv.kind]
              const active = conv.id === activeChatId
              const editing = editingId === conv.id
              return (
                <li key={conv.id} className="group/item relative">
                  {editing ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault()
                        commitRename()
                      }}
                      className="flex items-center gap-1 rounded-[10px] border border-primary-border bg-bg-elevated px-2 py-1.5"
                    >
                      <input
                        autoFocus
                        value={draftTitle}
                        onChange={(e) => setDraftTitle(e.target.value)}
                        onKeyDown={(e) => e.key === 'Escape' && setEditingId(null)}
                        onBlur={commitRename}
                        dir="auto"
                        className="min-w-0 flex-1 bg-transparent text-[13.5px] text-fg outline-none"
                      />
                      <button
                        type="submit"
                        aria-label={t.save}
                        onMouseDown={(e) => e.preventDefault()}
                        className="flex size-6 shrink-0 items-center justify-center rounded-md text-primary hover:bg-bg-muted"
                      >
                        <Check size={14} strokeWidth={2} />
                      </button>
                    </form>
                  ) : (
                    <div
                      className={`flex items-center rounded-[10px] transition-colors duration-150 ${
                        active
                          ? 'bg-primary-tint text-fg'
                          : 'text-fg hover:bg-bg-muted active:bg-bg-active'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onOpen(conv)}
                        aria-current={active ? 'page' : undefined}
                        className={`flex min-w-0 flex-1 items-center gap-2.5 ps-2.5 pe-1 text-start ${
                          roomy ? 'min-h-13 py-2' : 'min-h-10 py-1.5'
                        }`}
                      >
                        <Icon
                          size={16}
                          strokeWidth={1.6}
                          className={`shrink-0 ${active ? 'text-primary' : 'text-fg-muted'}`}
                        />
                        <span className="min-w-0 flex-1">
                          <span dir="auto" className="block truncate text-[13.5px] font-medium ltr:text-left rtl:text-right">
                            {conv.title}
                          </span>
                          {roomy && (
                            <span className="block truncate text-[12px] leading-[17px] text-fg-muted">
                              {(conv.tree ? t.tree.scenarios(scenarioCount(conv.tree)) : t.messageCount(conv.turns.length))} · {dateFormat.format(new Date(conv.updatedAt))}
                            </span>
                          )}
                        </span>
                      </button>
                      <div
                        className={`flex shrink-0 items-center gap-0.5 pe-1.5 transition-opacity ${
                          roomy
                            ? 'opacity-100'
                            : 'opacity-0 group-hover/item:opacity-100 focus-within:opacity-100'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => beginRename(conv)}
                          aria-label={t.rename}
                          title={t.rename}
                          className="flex size-7 items-center justify-center rounded-md text-fg-muted transition-colors hover:bg-bg-active hover:text-fg"
                        >
                          <Pencil size={13} strokeWidth={1.7} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(conv.id)}
                          aria-label={t.deleteChat}
                          title={t.deleteChat}
                          className="flex size-7 items-center justify-center rounded-md text-fg-muted transition-colors hover:bg-bg-active hover:text-danger"
                        >
                          <Trash2 size={13} strokeWidth={1.7} />
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </div>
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
  activeChatId,
  onChooseMode,
  onNewTask,
  onOpenHistory,
  onOpenEntry,
  onRenameEntry,
  onDeleteEntry,
  onToggleLang,
  onToggleTheme,
}: {
  lang: Lang
  theme: Theme
  open: boolean
  onToggleOpen: () => void
  /** The mode to highlight; null when none is (a task reopened from the history). */
  mode: Mode | null
  showHistory: boolean
  history: Conversation[]
  activeChatId: string | null
  onChooseMode: (mode: Mode) => void
  onNewTask: () => void
  onOpenHistory: () => void
  onOpenEntry: (entry: Conversation) => void
  onRenameEntry: (chatId: string, title: string) => void
  onDeleteEntry: (chatId: string) => void
  onToggleLang: () => void
  onToggleTheme: (origin?: ThemeToggleOrigin) => void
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
            <button
              type="button"
              onClick={() => {
                onNewTask()
                closeOverlay()
              }}
              aria-label={t.goHome}
              title={t.goHome}
              className={`flex shrink-0 items-center justify-center rounded-[10px] transition-opacity duration-150 hover:opacity-80 active:scale-[0.97] ${
                expanded ? '' : 'size-10 hover:bg-bg-muted'
              }`}
            >
              {expanded ? <Wordmark height={34} /> : <Logo size={26} />}
            </button>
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

          {/* New chat + primary mode navigation */}
          <div className={`mt-3 flex flex-col gap-1 ${expanded ? 'px-3' : 'px-2.5'}`}>
            <button
              type="button"
              onClick={() => {
                onNewTask()
                closeOverlay()
              }}
              title={expanded ? undefined : t.newChat}
              aria-label={t.newChat}
              className={`mb-1 flex h-10 w-full shrink-0 items-center rounded-[10px] border border-border bg-bg-elevated text-[14px] font-medium text-fg shadow-xs transition-colors duration-150 hover:border-primary-border hover:bg-bg-muted active:scale-[0.98] ${
                expanded ? 'justify-start gap-2.5 px-3' : 'justify-center px-0'
              }`}
            >
              <SquarePen size={17} strokeWidth={1.7} className="shrink-0 text-primary" />
              {expanded && <span className="truncate">{t.newChat}</span>}
            </button>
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
                  activeChatId={activeChatId}
                  onOpen={(entry) => {
                    onOpenEntry(entry)
                    closeOverlay()
                  }}
                  onRename={onRenameEntry}
                  onDelete={onDeleteEntry}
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
  onToggleTheme: (origin?: ThemeToggleOrigin) => void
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
  /** The mode to highlight; null when none is (a task reopened from the history). */
  mode: Mode | null
  showHistory: boolean
  onChooseMode: (mode: Mode) => void
}) {
  const t = COPY[lang]
  const index = showHistory || !mode ? -1 : MODES.indexOf(mode)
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
  activeChatId,
  onChooseMode,
  onOpenEntry,
  onRenameEntry,
  onDeleteEntry,
  onOpenHistory,
  onOpenPassage,
  onNewTask,
  onToggleTheme,
  onClose,
}: {
  lang: Lang
  theme: Theme
  /** The mode to highlight; null when none is (a task reopened from the history). */
  mode: Mode | null
  showHistory: boolean
  history: Conversation[]
  activeChatId: string | null
  onChooseMode: (mode: Mode) => void
  onOpenEntry: (entry: Conversation) => void
  onRenameEntry: (chatId: string, title: string) => void
  onDeleteEntry: (chatId: string) => void
  onOpenHistory: () => void
  onOpenPassage: (passageId: string) => void
  onNewTask: () => void
  onToggleTheme: (origin?: ThemeToggleOrigin) => void
  onClose: () => void
}) {
  const t = COPY[lang]
  const [query, setQuery] = useState('')
  const panel = useRef<HTMLDivElement>(null)
  const needle = query.trim().toLowerCase()
  const isId = PASSAGE_ID_RE.test(query.trim())
  const shown =
    needle && !isId
      ? history.filter((c) =>
          [c.title, ...c.turns.flatMap((turn) => [turn.prompt, turn.instruction ?? ''])]
            .join(' ')
            .toLowerCase()
            .includes(needle),
        )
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
          <button
            type="button"
            onClick={then(onNewTask)}
            aria-label={t.goHome}
            title={t.goHome}
            className="flex shrink-0 items-center rounded-[10px] transition-opacity duration-150 hover:opacity-80 active:scale-[0.97]"
          >
            <Wordmark height={34} />
          </button>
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
              activeChatId={activeChatId}
              onOpen={(entry) => then(() => onOpenEntry(entry))()}
              onRename={onRenameEntry}
              onDelete={onDeleteEntry}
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
