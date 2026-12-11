// The composer (Design.md §8.2): text for a question or a brief, a drop zone for a document.

import { ArrowUp, FileText, Square, Upload, X } from 'lucide-react'
import { useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import type { TaskInput } from '../api/types'
import { COPY, type Lang, type Mode } from '../i18n'
import { ACCEPT, fileProblem } from '../lib/files'

export function Composer({
  mode,
  lang,
  running,
  onSubmit,
  onStop,
  draft,
  setDraft,
  placeholder,
  allowTextOnly = false,
}: {
  mode: Mode
  lang: Lang
  running: boolean
  onSubmit: (input: TaskInput) => void
  onStop: () => void
  draft: string
  setDraft: (text: string) => void
  placeholder?: string
  allowTextOnly?: boolean
}) {
  const t = COPY[lang]
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  const choose = (picked: File | undefined) => {
    if (!picked) return
    const problem = fileProblem(picked)
    if (problem) return setFileError(t[problem])
    setFileError(null)
    setFile(picked)
  }

  const text = draft.trim()
  const ready = mode === 'document' ? (allowTextOnly ? !!file || !!text : !!file) : !!text

  const submit = (event?: FormEvent) => {
    event?.preventDefault()
    if (running || !ready) return
    if (mode === 'document' && file) onSubmit({ kind: 'document', file, instruction: text || undefined })
    else if (mode === 'brief') onSubmit({ kind: 'brief', brief: text })
    else onSubmit({ kind: 'question', question: text })
    setDraft('')
    setFile(null)
  }

  const onKey = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) submit(event)
  }

  return (
    <form onSubmit={submit} className="w-full">
      {mode === 'document' && (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            choose(e.dataTransfer.files[0])
          }}
          className="mb-3 flex min-h-[80px] items-center justify-center rounded-2xl border border-dashed border-border-strong bg-bg-elevated/90 px-4 py-3.5 transition-colors hover:border-primary-border"
        >
          {file ? (
            <span className="flex max-w-full items-center gap-2 text-body">
              <FileText size={18} strokeWidth={1.6} className="shrink-0 text-primary" />
              <bdi className="truncate font-medium">{file.name}</bdi>
              <span className="shrink-0 text-caption text-fg-muted">
                · <bdi>{t.fileSize(Math.ceil(file.size / 1024))}</bdi>
              </span>
              <button
                type="button"
                aria-label={t.removeFile}
                onClick={() => setFile(null)}
                className="ms-1 shrink-0 rounded-md p-1 text-fg-muted transition-colors hover:bg-bg-muted hover:text-fg"
              >
                <X size={16} strokeWidth={1.6} />
              </button>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              className="flex flex-wrap items-center justify-center gap-2 text-body text-fg-muted transition-colors hover:text-fg"
            >
              <Upload size={18} strokeWidth={1.6} className="text-primary" />
              {t.upload}
              <span className="text-primary underline underline-offset-2">{t.chooseFile}</span>
            </button>
          )}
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
        </div>
      )}
      {fileError && <p className="mb-2 text-small text-danger">{fileError}</p>}
      <div className="flex items-end gap-2 rounded-2xl border border-border bg-bg-elevated/95 px-4 py-3 shadow-card transition-colors duration-150 focus-within:border-primary-border">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKey}
          dir={draft ? 'auto' : undefined}
          rows={mode === 'brief' ? 3 : 1}
          placeholder={placeholder ?? t.placeholder[mode]}
          aria-label={placeholder ?? t.placeholder[mode]}
          className="max-h-[160px] min-h-[24px] flex-1 resize-none bg-transparent text-[16px] leading-6 text-fg outline-none placeholder:text-fg-muted md:text-[15.5px] rtl:leading-7"
        />
        {running ? (
          <button
            type="button"
            onClick={onStop}
            className="flex h-9 shrink-0 items-center gap-1.5 rounded-[10px] border border-border-strong bg-bg-subtle px-3 text-small text-fg transition-colors hover:bg-bg-muted"
          >
            <Square size={12} strokeWidth={2} fill="currentColor" />
            {t.stop}
          </button>
        ) : (
          <button
            type="submit"
            disabled={!ready}
            aria-label={t.send}
            title={mode === 'document' && !file && !allowTextOnly ? t.fileRequired : t.send}
            className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-primary-bg text-on-primary transition-colors duration-150 hover:bg-primary-bg-hover active:scale-[0.97] disabled:bg-bg-muted disabled:text-fg-muted"
          >
            <ArrowUp size={18} strokeWidth={1.8} />
          </button>
        )}
      </div>
    </form>
  )
}
