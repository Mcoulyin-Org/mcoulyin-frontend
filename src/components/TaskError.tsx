// User-facing error state when a task fails, with a clear message and a retry action.

import { CircleAlert, RotateCcw } from 'lucide-react'
import { COPY, type Lang } from '../i18n'
import { describeError } from '../lib/errors'

export function TaskError({ error, lang, onRetry }: { error: Error; lang: Lang; onRetry: () => void }) {
  const t = COPY[lang]
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-xl border border-border bg-bg-elevated/95 p-4 text-body shadow-card sm:flex-row sm:items-start sm:justify-between"
    >
      <div className="flex min-w-0 gap-2.5">
        <CircleAlert size={18} strokeWidth={1.7} className="mt-0.5 shrink-0 text-danger" />
        <p className="min-w-0 text-fg">{describeError(error, t)}</p>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 self-start rounded-[8px] border border-border-strong bg-bg-subtle px-3 text-small font-medium text-fg transition-colors duration-150 hover:border-primary-border hover:bg-bg-muted"
      >
        <RotateCcw size={14} strokeWidth={1.7} />
        {t.retry}
      </button>
    </div>
  )
}
