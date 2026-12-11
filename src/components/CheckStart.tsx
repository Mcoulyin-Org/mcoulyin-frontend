// The check mode before a document is sent (S-FR-CheckEmpty): a large drop zone, what to check,
// and one ink button that stays disabled until a file is in.

import { FileText, Upload, X } from 'lucide-react'
import { useId, useState, type FormEvent } from 'react'
import type { TaskInput } from '../api/types'
import { COPY, type Lang } from '../i18n'
import { ACCEPT, fileProblem } from '../lib/files'

export function CheckStart({ lang, onSubmit }: { lang: Lang; onSubmit: (input: TaskInput) => void }) {
  const t = COPY[lang]
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [instruction, setInstruction] = useState('')
  const [dragging, setDragging] = useState(false)
  const ids = { file: useId(), instruction: useId(), hint: useId() }

  const choose = (picked: File | undefined) => {
    if (!picked) return
    const problem = fileProblem(picked)
    if (problem) return setFileError(t[problem])
    setFileError(null)
    setFile(picked)
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!file) return
    onSubmit({ kind: 'document', file, instruction: instruction.trim() || undefined })
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5 py-2 md:py-8">
      <div className="flex flex-col gap-1.5">
        <h2 className="text-[24px] leading-[32px] font-medium tracking-[-0.01em] rtl:leading-[40px] rtl:tracking-normal">
          {t.modeTitles.document}
        </h2>
        <p className="text-[15px] leading-6 text-fg-muted rtl:text-[15.5px] rtl:leading-7">{t.checkIntro}</p>
      </div>

      {file ? (
        <div className="flex items-center gap-3 rounded-2xl border border-border bg-bg-elevated px-5 py-4 shadow-card">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-border bg-primary-tint text-primary">
            <FileText size={20} strokeWidth={1.6} />
          </span>
          <span className="min-w-0 flex-1">
            <bdi className="block truncate text-[15px] font-medium">{file.name}</bdi>
            <span className="text-caption text-fg-muted">{t.fileSize(Math.ceil(file.size / 1024))}</span>
          </span>
          <button
            type="button"
            aria-label={t.removeFile}
            title={t.removeFile}
            onClick={() => setFile(null)}
            className="rounded-md p-1.5 text-fg-muted transition-colors hover:bg-bg-muted hover:text-fg"
          >
            <X size={18} strokeWidth={1.6} />
          </button>
        </div>
      ) : (
        <label
          htmlFor={ids.file}
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragging(false)
            choose(e.dataTransfer.files[0])
          }}
          className={`flex cursor-pointer flex-col items-center gap-2.5 rounded-2xl border-[1.5px] border-dashed px-6 py-9 text-center transition-colors duration-150 ${
            dragging
              ? 'border-primary bg-primary-tint'
              : 'border-border-strong bg-bg-elevated/90 hover:border-primary-border hover:bg-bg-elevated'
          }`}
        >
          <span className="flex size-11 items-center justify-center rounded-xl border border-border bg-primary-tint text-primary">
            <Upload size={20} strokeWidth={1.6} />
          </span>
          <span className="text-[15px] font-medium">{t.upload}</span>
          <span className="text-caption text-fg-muted">
            {t.or} <span className="text-primary underline underline-offset-2">{t.browseFiles}</span> · {t.maxSize}
          </span>
        </label>
      )}
      <input
        id={ids.file}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        onChange={(e) => {
          choose(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      {fileError && (
        <p role="alert" className="-mt-2 text-small text-danger">
          {fileError}
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor={ids.instruction} className="text-small font-medium">
          {t.whatToCheck}
        </label>
        <textarea
          id={ids.instruction}
          rows={2}
          value={instruction}
          onChange={(e) => setInstruction(e.target.value)}
          dir={instruction ? 'auto' : undefined}
          placeholder={t.whatToCheckExample}
          className="resize-none rounded-xl border border-border bg-bg-elevated px-3.5 py-2.5 text-[16px] text-fg shadow-card outline-none transition-colors placeholder:text-fg-muted focus:border-primary-border md:text-body"
        />
      </div>

      <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-3">
        <button
          type="submit"
          disabled={!file}
          aria-describedby={file ? undefined : ids.hint}
          className="h-11 rounded-[10px] bg-primary-bg px-4 text-[14px] font-medium text-on-primary transition-colors duration-150 hover:bg-primary-bg-hover active:scale-[0.98] disabled:bg-bg-muted disabled:text-fg-muted md:h-9"
        >
          {t.startCheck}
        </button>
        {!file && (
          <span id={ids.hint} className="text-caption text-fg-muted">
            {t.fileRequired}
          </span>
        )}
      </div>
      <p className="text-caption text-fg-muted">{t.fictionalOnly}</p>
    </form>
  )
}
