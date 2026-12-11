// The home screen (C1-Home): greeting, a composer with the three modes, and four ways in.

import { ArrowRight, FileCheck, FileText, MessageSquare, Pencil, Plus, X } from 'lucide-react'
import { useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react'
import type { TaskInput } from '../api/types'
import { COPY, type Lang, type Mode } from '../i18n'
import { ACCEPT, fileProblem } from '../lib/files'
import { useIsPhone } from '../lib/media'
import { LangSwitch } from './Chrome'
import { Wordmark } from './ui'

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
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const ready = !!text || !!file

  const choose = (picked: File | undefined) => {
    if (!picked) return
    const problem = fileProblem(picked)
    if (problem) return setFileError(t[problem])
    setFileError(null)
    setFile(picked)
  }

  // An attached file turns the typed text into the instruction of a document check.
  const submit = (event?: FormEvent) => {
    event?.preventDefault()
    if (file) onSubmit({ kind: 'document', file, instruction: text || undefined })
    else if (text) onSubmit({ kind: 'question', question: text })
    else return
    setDraft('')
    setFile(null)
  }

  const onKey = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) submit(event)
  }

  return (
    <main className="bg-grid flex min-w-0 flex-1 flex-col items-center overflow-y-auto px-4 md:px-8">
      {/* Phones: the name and one line in the middle, the composer last, within thumb reach */}
      <div className="flex w-full max-w-[720px] flex-1 flex-col gap-3 md:my-auto md:flex-none md:gap-7 md:py-10">
        <div className="my-auto flex flex-col items-center gap-3 pb-6 text-center md:hidden">
          <Wordmark height={44} />
          <p className="text-[16px] leading-7 font-medium text-fg-muted">{t.homeTagline}</p>
        </div>
        <div className="hidden flex-col gap-2 text-center md:flex">
          <h1 className="text-display tracking-[-0.02em] rtl:tracking-normal">{t.hello(hour)}</h1>
          <p className="text-[16.5px] text-fg-muted rtl:leading-8">{t.homeIntro}</p>
        </div>

        <form
          onSubmit={submit}
          className="flex flex-col gap-3.5 rounded-2xl border border-border bg-bg-elevated/95 shadow-card transition-colors duration-150 focus-within:border-primary-border max-md:sticky max-md:bottom-0 max-md:mb-2 max-md:flex-row max-md:flex-wrap max-md:items-center max-md:gap-1 max-md:p-1.5 max-md:shadow-[0_-12px_16px_var(--color-bg)] md:px-4 md:pt-4 md:pb-3"
        >
          {file && (
            <div className="flex max-w-full items-center gap-2 self-start rounded-md border border-border bg-bg-subtle px-2.5 py-1 max-md:order-first max-md:mx-1 max-md:mt-0.5">
              <FileText size={15} strokeWidth={1.6} className="shrink-0 text-primary" />
              <bdi className="max-w-[220px] truncate text-small font-medium">{file.name}</bdi>
              <span className="shrink-0 text-caption text-fg-muted">{t.fileSize(Math.ceil(file.size / 1024))}</span>
              <button
                type="button"
                aria-label={t.removeFile}
                title={t.removeFile}
                onClick={() => setFile(null)}
                className="shrink-0 rounded p-0.5 text-fg-muted transition-colors hover:bg-bg-muted hover:text-fg"
              >
                <X size={14} strokeWidth={1.8} />
              </button>
            </div>
          )}
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKey}
            dir={draft ? 'auto' : undefined}
            rows={phone ? 1 : 2}
            autoFocus={!phone}
            placeholder={file ? t.whatToCheckExample : t.placeholder.question}
            aria-label={file ? t.whatToCheck : t.placeholder.question}
            className="resize-none bg-transparent p-1 text-[16px] leading-6 text-fg outline-none placeholder:text-fg-muted max-md:order-2 max-md:min-w-0 max-md:flex-1 rtl:leading-7"
          />
          {fileError && (
            <p role="alert" className="text-small text-danger max-md:order-4 max-md:w-full max-md:px-2 max-md:pb-1">
              {fileError}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2 max-md:contents">
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              aria-label={t.attach}
              title={t.attach}
              className="flex size-11 shrink-0 items-center justify-center rounded-[10px] text-fg transition-colors duration-150 hover:bg-bg-muted hover:text-fg max-md:order-1 md:size-[34px] md:text-fg-icon"
            >
              <Plus size={18} strokeWidth={1.7} />
            </button>
            <input
              ref={fileInput}
              type="file"
              accept={ACCEPT}
              className="hidden"
              onChange={(e) => {
                choose(e.target.files?.[0])
                e.target.value = ''
              }}
            />
            <div
              role="group"
              aria-label={t.modeGroup}
              className="hidden gap-0.5 rounded-[10px] border border-border bg-bg-segment p-0.5 md:flex"
            >
              {(['question', 'document', 'brief'] as Mode[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={key === 'question'}
                  onClick={() => onChooseMode(key)}
                  className={`h-[30px] rounded-[7px] px-3 text-[13px] font-medium transition-colors duration-150 ${
                    key === 'question'
                      ? 'bg-bg-elevated text-fg shadow-xs ring-1 ring-border'
                      : 'text-fg-muted hover:text-fg'
                  }`}
                >
                  {t.modes[key]}
                </button>
              ))}
            </div>
            <div className="ms-auto flex items-center gap-2 max-md:order-3">
              <div className="hidden md:block">
                <LangSwitch lang={lang} onToggle={onToggleLang} size="sm" />
              </div>
              <button
                type="submit"
                disabled={!ready}
                aria-label={t.send}
                title={t.send}
                className="flex size-[46px] items-center justify-center rounded-[12px] bg-primary-bg text-on-primary transition-colors duration-150 hover:bg-primary-bg-hover active:scale-[0.97] disabled:bg-bg-muted disabled:text-fg-muted md:size-9 md:rounded-[10px]"
              >
                <ArrowRight size={18} strokeWidth={1.8} className="rtl:-scale-x-100" />
              </button>
            </div>
          </div>
        </form>

        <div className="hidden gap-2.5 md:grid md:grid-cols-2">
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
      <p className="mb-5 hidden shrink-0 pt-2 text-center text-caption text-fg-muted md:block">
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
      className="group grid min-h-14 grid-cols-[36px_1fr_20px] items-center gap-3 rounded-xl border border-border bg-bg-elevated/90 px-3.5 py-2.5 text-start shadow-card transition-[border-color,background-color,transform] duration-150 hover:-translate-y-px hover:border-primary-border hover:bg-bg-elevated active:translate-y-0 md:px-4 md:py-3.5"
    >
      <span className="flex size-9 items-center justify-center rounded-[9px] bg-primary-tint text-primary transition-colors duration-150">
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block text-[14.5px] font-medium text-fg rtl:text-[15.5px] rtl:leading-7">{title}</span>
        <span className="block truncate text-[13px] text-fg-muted rtl:text-[13.5px] rtl:leading-6">{hint}</span>
      </span>
      <span aria-hidden className="text-fg-muted transition-transform duration-150 group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5">
        ›
      </span>
    </button>
  )
}
