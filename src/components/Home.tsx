// The home screen (C1-Home): greeting, a composer with the three modes, and four ways in.

import { ArrowRight, FileCheck, MessageSquare, Pencil, Plus } from 'lucide-react'
import { useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react'
import type { TaskInput } from '../api/types'
import { COPY, type Lang, type Mode } from '../i18n'

export function Home({
  lang,
  draft,
  setDraft,
  onSubmit,
  onChooseMode,
  onToggleLang,
  onOpenLookup,
}: {
  lang: Lang
  draft: string
  setDraft: (text: string) => void
  onSubmit: (input: TaskInput) => void
  onChooseMode: (mode: Mode) => void
  onToggleLang: () => void
  onOpenLookup: () => void
}) {
  const t = COPY[lang]
  const text = draft.trim()
  const [hour] = useState(() => new Date().getHours())

  const submit = (event?: FormEvent) => {
    event?.preventDefault()
    if (!text) return
    onSubmit({ kind: 'question', question: text })
    setDraft('')
  }

  const onKey = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) submit(event)
  }

  return (
    <main className="flex min-w-0 flex-1 flex-col items-center overflow-y-auto bg-bg px-8">
      <div className="flex w-full max-w-[720px] flex-col gap-7 pt-[150px]">
        <div className="flex flex-col gap-2 text-center">
          <h1 className="text-display tracking-[-0.02em] rtl:tracking-normal">{t.hello(hour)}</h1>
          <p className="text-[17px] text-fg-muted rtl:leading-8">{t.homeIntro}</p>
        </div>

        <form
          onSubmit={submit}
          className="flex flex-col gap-3.5 rounded-2xl border border-border bg-bg-subtle px-4 pt-4 pb-3 focus-within:border-border-strong"
        >
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKey}
            dir={draft ? 'auto' : undefined}
            rows={2}
            autoFocus
            placeholder={t.placeholder.question}
            aria-label={t.placeholder.question}
            className="resize-none bg-transparent p-1 text-[16px] leading-6 outline-none placeholder:text-fg-muted rtl:leading-7"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onChooseMode('document')}
              aria-label={t.attach}
              title={t.attach}
              className="flex size-[34px] items-center justify-center rounded-md text-fg-icon hover:bg-bg-muted"
            >
              <Plus size={18} strokeWidth={1.7} />
            </button>
            <div role="group" aria-label={t.modeGroup} className="flex gap-0.5 rounded-md bg-bg-segment p-0.5">
              {(['question', 'document', 'brief'] as Mode[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={key === 'question'}
                  onClick={() => onChooseMode(key)}
                  className={`h-[30px] rounded-[8px] px-3 text-[13px] font-medium ${
                    key === 'question'
                      ? 'bg-bg text-fg shadow-[0_0_0_1px_var(--color-border)]'
                      : 'text-fg-muted hover:text-fg'
                  }`}
                >
                  {t.modes[key]}
                </button>
              ))}
            </div>
            <div className="ms-auto flex items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleLang}
                aria-label={t.switchLang}
                title={t.switchLang}
                className="h-[30px] rounded-[8px] px-2.5 text-[13px] font-medium text-fg-muted hover:bg-bg-muted"
              >
                FR · ع
              </button>
              <button
                type="submit"
                disabled={!text}
                aria-label={t.send}
                title={t.send}
                className="flex size-9 items-center justify-center rounded-md bg-primary text-white transition-colors duration-[120ms] hover:bg-primary-hover disabled:bg-bg-muted disabled:text-fg-muted"
              >
                <ArrowRight size={18} strokeWidth={1.8} className="rtl:-scale-x-100" />
              </button>
            </div>
          </div>
        </form>

        <div className="grid grid-cols-2 gap-2.5">
          <Card
            icon={<MessageSquare size={18} strokeWidth={1.6} />}
            title={t.homeCards.ask.title}
            hint={t.homeCards.ask.hint}
            onClick={() => setDraft(t.homeCards.ask.prompt)}
          />
          <Card
            icon={<FileCheck size={18} strokeWidth={1.6} />}
            title={t.homeCards.check.title}
            hint={t.homeCards.check.hint}
            onClick={() => onChooseMode('document')}
          />
          <Card
            icon={<Pencil size={18} strokeWidth={1.6} />}
            title={t.homeCards.draft.title}
            hint={t.homeCards.draft.hint}
            onClick={() => onChooseMode('brief')}
          />
          <Card
            icon={<span className="font-mono text-[12px] font-medium text-primary">ID</span>}
            title={t.homeCards.lookup.title}
            hint={t.homeCards.lookup.hint}
            onClick={onOpenLookup}
          />
        </div>
      </div>
      <p className="mt-auto mb-6 pt-8 text-center text-caption text-fg-muted">
        {t.corpusLine} {t.disclaimer}
      </p>
    </main>
  )
}

function Card({ icon, title, hint, onClick }: { icon: ReactNode; title: string; hint: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="grid grid-cols-[36px_1fr_20px] items-center gap-3 rounded-lg border border-border bg-bg px-4 py-3.5 text-start hover:bg-bg-subtle"
    >
      <span className="flex size-9 items-center justify-center rounded-[9px] bg-bg-muted text-primary">{icon}</span>
      <span className="min-w-0">
        <span className="block text-[14.5px] font-medium rtl:text-[15.5px] rtl:leading-7">{title}</span>
        <span className="block truncate text-[13px] text-fg-muted rtl:text-[13.5px] rtl:leading-6">{hint}</span>
      </span>
      <span aria-hidden className="text-fg-muted rtl:-scale-x-100">
        ›
      </span>
    </button>
  )
}
