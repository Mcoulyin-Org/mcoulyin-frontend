// The composer (Design.md §8.2): text for a question or a brief, a drop zone for a document.

import { ArrowUp, FileText, Square, Upload, X } from 'lucide-react'
import { useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import type { TaskInput } from '../api/types'
import { COPY, type Lang, type Mode } from '../i18n'

const MAX_BYTES = 20 * 1024 * 1024
const ACCEPT = '.pdf,.doc,.docx,.txt,.md'

export function Composer({
  mode,
  lang,
  running,
  onSubmit,
  onStop,
  draft,
  setDraft,
}: {
  mode: Mode
  lang: Lang
  running: boolean
  onSubmit: (input: TaskInput) => void
  onStop: () => void
  draft: string
  setDraft: (text: string) => void
}) {
  const t = COPY[lang]
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  const choose = (picked: File | undefined) => {
    if (!picked) return
    const ext = picked.name.slice(picked.name.lastIndexOf('.')).toLowerCase()
    if (!ACCEPT.split(',').includes(ext)) return setFileError(t.badFormat)
    if (picked.size > MAX_BYTES) return setFileError(t.tooLarge)
    setFileError(null)
    setFile(picked)
  }

  const text = draft.trim()
  const ready = mode === 'document' ? !!file : !!text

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
          className="mb-3 flex min-h-[88px] items-center justify-center rounded-2xl border border-dashed border-border-strong bg-bg px-4 py-4"
        >
          {file ? (
            <span className="flex items-center gap-2 text-body">
              <FileText size={18} strokeWidth={1.6} className="text-fg-icon" />
              <bdi className="font-medium">{file.name}</bdi>
              <span className="text-caption text-fg-muted">
                · <bdi>{t.fileSize(Math.ceil(file.size / 1024))}</bdi>
              </span>
              <button
                type="button"
                aria-label={t.removeFile}
                onClick={() => setFile(null)}
                className="ms-1 rounded-md p-1 text-fg-muted hover:bg-bg-muted"
              >
                <X size={16} strokeWidth={1.6} />
              </button>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              className="flex items-center gap-2 text-body text-fg-muted hover:text-fg"
            >
              <Upload size={18} strokeWidth={1.6} />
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
      {fileError && <p className="mb-2 text-small text-fg">{fileError}</p>}
      <div className="flex items-end gap-2 rounded-2xl border border-border bg-bg-subtle px-4 py-3 focus-within:border-border-strong">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKey}
          dir={draft ? 'auto' : undefined}
          rows={mode === 'brief' ? 3 : 1}
          placeholder={t.placeholder[mode]}
          aria-label={t.placeholder[mode]}
          className="max-h-[160px] min-h-[24px] flex-1 resize-none bg-transparent text-[15.5px] leading-6 outline-none placeholder:text-fg-muted"
        />
        {running ? (
          <button
            type="button"
            onClick={onStop}
            className="flex h-9 items-center gap-1.5 rounded-md border border-border-strong bg-bg px-3 text-small hover:bg-bg-subtle"
          >
            <Square size={12} strokeWidth={2} fill="currentColor" />
            {t.stop}
          </button>
        ) : (
          <button
            type="submit"
            disabled={!ready}
            aria-label={t.send}
            title={mode === 'document' && !file ? t.fileRequired : t.send}
            className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary text-white transition-colors duration-[120ms] hover:bg-primary-hover disabled:bg-bg-muted disabled:text-fg-muted"
          >
            <ArrowUp size={18} strokeWidth={1.8} />
          </button>
        )}
      </div>
    </form>
  )
}
