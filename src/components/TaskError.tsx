// A task that failed before its result: what happened in the interface language, a retry, and the
// server's own words underneath for whoever runs the demo.

import { CircleAlert } from 'lucide-react'
import { COPY, type Lang } from '../i18n'
import { describeError } from '../lib/errors'

export function TaskError({ error, lang, onRetry }: { error: Error; lang: Lang; onRetry: () => void }) {
  const t = COPY[lang]
  return (
    <div role="alert" className="flex gap-2.5 text-body">
      <CircleAlert size={18} strokeWidth={1.6} className="mt-0.5 shrink-0 text-fg-icon" />
      <div className="min-w-0">
        <p>
          {describeError(error, t)}{' '}
          <button type="button" onClick={onRetry} className="text-primary underline underline-offset-2">
            {t.retry}
          </button>
        </p>
        <p className="mt-1 text-caption break-words text-fg-muted" dir="ltr">
          <bdi>{error.message}</bdi>
        </p>
      </div>
    </div>
  )
}
