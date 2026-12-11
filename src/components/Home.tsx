// The home screen (C1-Home): greeting, a composer with the three modes, and four ways in.

import { ArrowRight, FileCheck, MessageSquare, Pencil, Plus } from 'lucide-react'
import { useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react'
import type { TaskInput } from '../api/types'
import { COPY, type Lang, type Mode } from '../i18n'
import { useIsPhone } from '../lib/media'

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
  const phone = useIsPhone()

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
    <main className="flex min-w-0 flex-1 flex-col items-center overflow-y-auto bg-bg px-4 md:px-8">
      {/* Phones put the composer last, within thumb reach (M-FR-Home) */}
      <div className="flex w-full max-w-[720px] flex-1 flex-col gap-3 pt-10 md:flex-none md:gap-7 md:pt-[150px]">
        <div className="flex flex-col gap-1.5 pb-3 md:gap-2 md:pb-0 md:text-center">
          <h1 className="text-[28px] leading-9 font-medium tracking-[-0.02em] md:text-display rtl:tracking-normal max-md:rtl:leading-[44px]">
            {t.hello(hour)}
          </h1>
          <p className="text-[15px] leading-6 text-fg-muted md:text-[17px] md:leading-normal rtl:leading-7 md:rtl:leading-8">
            {t.homeIntro}
          </p>
        </div>

        <form
          onSubmit={submit}
          className="sticky bottom-0 order-last mt-auto flex flex-col gap-3.5 rounded-2xl border border-border bg-bg-subtle px-3 pt-3 pb-2.5 focus-within:border-border-strong max-md:mb-3 max-md:shadow-[0_-12px_16px_var(--color-bg)] md:static md:order-none md:mt-0 md:px-4 md:pt-4 md:pb-3"
        >
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKey}
            dir={draft ? 'auto' : undefined}
            rows={phone ? 1 : 2}
            autoFocus={!phone}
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
              className="flex size-11 items-center justify-center rounded-md text-fg-icon hover:bg-bg-muted md:size-[34px]"
            >
              <Plus size={18} strokeWidth={1.7} />
            </button>
            <div
              role="group"
              aria-label={t.modeGroup}
              className="hidden gap-0.5 rounded-md bg-bg-segment p-0.5 md:flex"
            >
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
                className="hidden h-[30px] rounded-[8px] px-2.5 text-[13px] font-medium text-fg-muted hover:bg-bg-muted md:block"
              >
                FR · ع
              </button>
              <button
                type="submit"
                disabled={!text}
                aria-label={t.send}
                title={t.send}
                className="flex size-11 items-center justify-center rounded-md bg-primary text-white transition-colors md:size-9 duration-[120ms] hover:bg-primary-hover disabled:bg-bg-muted disabled:text-fg-muted"
              >
                <ArrowRight size={18} strokeWidth={1.8} className="rtl:-scale-x-100" />
              </button>
            </div>
          </div>
        </form>

        <div className="grid gap-2.5 md:grid-cols-2">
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
        <p className="text-caption text-fg-muted md:hidden">{t.disclaimer}</p>
      </div>
      <p className="mt-auto mb-6 hidden pt-8 text-center text-caption text-fg-muted md:block">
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
      className="grid min-h-14 grid-cols-[36px_1fr_20px] items-center gap-3 rounded-lg border border-border bg-bg px-3.5 py-2 text-start hover:bg-bg-subtle active:bg-bg-subtle md:px-4 md:py-3.5"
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
