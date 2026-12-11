// The phone chrome (M-FR-Home, M-FR-Answer): a top bar with the logo, the screen title and the
// language switch, and a bottom bar with the three modes and the history.

import { FileCheck, History, MessageSquare, Pencil, Search } from 'lucide-react'
import { COPY, type Lang, type Mode } from '../i18n'
import { Logo } from './ui'

const MODE_ICONS = { question: MessageSquare, document: FileCheck, brief: Pencil }

export function MobileHeader({
  lang,
  title,
  onToggleLang,
  onOpenLookup,
  onHome,
}: {
  lang: Lang
  title: string
  onToggleLang: () => void
  onOpenLookup: () => void
  onHome: () => void
}) {
  const t = COPY[lang]
  return (
    <header className="flex h-[52px] shrink-0 items-center gap-2 border-b border-border bg-bg ps-3 pe-2 md:hidden">
      <button
        type="button"
        onClick={onHome}
        aria-label={t.newTask}
        className="-ms-1 flex size-10 shrink-0 items-center justify-center rounded-md"
      >
        <Logo size={24} />
      </button>
      <span className="min-w-0 flex-1 truncate text-[15px] font-medium">{title}</span>
      <button
        type="button"
        onClick={onOpenLookup}
        aria-label={t.idLookup}
        className="flex size-10 shrink-0 items-center justify-center rounded-md text-fg-icon active:bg-bg-muted"
      >
        <Search size={18} strokeWidth={1.6} />
      </button>
      <div
        role="group"
        aria-label={t.switchLang}
        className="flex shrink-0 overflow-hidden rounded-[8px] border border-border text-[13px] font-semibold"
      >
        {(['fr', 'ar'] as Lang[]).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={lang === key}
            onClick={() => lang !== key && onToggleLang()}
            lang={key}
            className={`h-[30px] w-9 ${lang === key ? 'bg-ink text-white' : 'bg-bg text-fg'} ${
              key === 'ar' ? 'text-[14px]' : ''
            }`}
          >
            {key === 'fr' ? 'FR' : 'ع'}
          </button>
        ))}
      </div>
    </header>
  )
}

export function MobileNav({
  lang,
  mode,
  showHistory,
  onChooseMode,
  onOpenHistory,
}: {
  lang: Lang
  mode: Mode
  showHistory: boolean
  onChooseMode: (mode: Mode) => void
  onOpenHistory: () => void
}) {
  const t = COPY[lang]
  const item = (current: boolean) =>
    `flex flex-col items-center justify-center gap-[3px] text-[12px] ${
      current ? 'font-semibold text-primary' : 'font-medium text-fg-muted'
    }`
  return (
    <nav
      aria-label={t.modeGroup}
      className="grid shrink-0 grid-cols-4 border-t border-border bg-bg-subtle pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {(Object.keys(MODE_ICONS) as Mode[]).map((key) => {
        const Icon = MODE_ICONS[key]
        const current = !showHistory && mode === key
        return (
          <button
            key={key}
            type="button"
            onClick={() => onChooseMode(key)}
            aria-current={current ? 'page' : undefined}
            className={`h-16 ${item(current)}`}
          >
            <Icon size={22} strokeWidth={1.6} />
            {t.modes[key]}
          </button>
        )
      })}
      <button
        type="button"
        onClick={onOpenHistory}
        aria-current={showHistory ? 'page' : undefined}
        className={`h-16 ${item(showHistory)}`}
      >
        <History size={22} strokeWidth={1.6} />
        {t.history}
      </button>
    </nav>
  )
}
