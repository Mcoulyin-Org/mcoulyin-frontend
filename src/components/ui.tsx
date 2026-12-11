// Small shared pieces: the logo, citation markers, placeholder tokens, finding tags, spinner.

import type { ReactNode } from 'react'
import type { FindingStatus, Language } from '../api/types'
import { APP_NAME } from '../config'
import { formatCitation, type Source } from '../lib/citations'

/** The mark from the final screens: a cedar outline, rail at 28px, assistant avatar at 20px. */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="2 2 82 82" fill="none" className="block shrink-0">
      <path
        d="M63.757 51.097C63.757 51.097 77.0701 63.0846 77.7147 64.5622C78.3594 66.0398 78.5248 67.2366 78.2087 68.9198C77.8601 70.7761 77.154 71.7869 75.8227 73.1268C75.5421 73.4092 75.3753 73.5594 75.0651 73.8091C73.5959 74.9916 72.5155 75.5432 70.6402 75.7435C68.4396 75.9786 65.8187 74.9557 65.1558 74.3166C64.493 73.6774 51.1966 60.8467 51.1966 60.8467"
        stroke="var(--color-primary)"
        strokeWidth="6.38578"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M58.7359 10.8944L71.3654 23.4151C75.9571 27.9673 75.9892 35.3798 71.437 39.9715L40.5382 71.1389C35.986 75.7307 28.5735 75.7627 23.9818 71.2106L11.3523 58.6899C6.76055 54.1377 6.72848 46.7252 11.2806 42.1335L42.1795 10.9661C46.7316 6.37436 54.1442 6.34229 58.7359 10.8944Z"
        stroke="var(--color-primary)"
        strokeWidth="6.38578"
      />
    </svg>
  )
}

export function Wordmark({ size = 28 }: { size?: number }) {
  return (
    <span className="flex min-w-0 items-center gap-2" dir="ltr">
      <Logo size={size} />
      <span className="truncate font-medium tracking-[-0.01em]" style={{ fontSize: Math.round(size * 0.8) }}>
        {APP_NAME}
      </span>
    </span>
  )
}

export function Spinner({ size = 12 }: { size?: number }) {
  return (
    <span
      aria-hidden
      className="inline-block shrink-0 rounded-full border-[1.5px] border-primary border-t-transparent"
      style={{ width: size, height: size, animation: 'spin 0.8s linear infinite' }}
    />
  )
}

/** One numbered marker after a claim; opens its source (Design.md §8.4). */
export function CitationMarker({
  source,
  active,
  onOpen,
  label,
  language,
}: {
  source: Source
  active: boolean
  onOpen: (source: Source) => void
  label: string
  language: Language
}) {
  const ref = formatCitation(source.citation, language)
  return (
    <button
      type="button"
      onClick={() => onOpen(source)}
      aria-label={`${label} ${source.n}${language === 'ar' ? ': ' : ' : '}${ref}`}
      title={ref}
      className={`mx-[2px] inline-flex h-6 min-w-6 max-md:rounded-[6px] max-md:text-[12px] md:h-[18px] md:min-w-[18px] -translate-y-[1px] items-center justify-center rounded-xs border px-1 align-middle text-[11px] leading-[18px] font-semibold transition-colors duration-[120ms] ${
        active
          ? 'border-primary bg-primary text-white'
          : 'border-primary-border bg-bg text-primary hover:bg-primary-tint'
      }`}
    >
      {source.n}
    </button>
  )
}

/** A placeholder to fill in, such as [DURÉE ≤ 36 MOIS] (Design.md §8.9). Never filled for you. */
export function PlaceholderToken({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-[4px] bg-primary-tint px-[5px] py-px font-mono text-[13px] text-primary">
      <bdi>{children}</bdi>
    </span>
  )
}

/** Shape before colour: solid for non-compliant, dashed for missing (Design.md §8.7). */
export function FindingTag({ status, label }: { status: FindingStatus | 'refused'; label: string }) {
  const style = {
    contradicted: 'h-6 bg-danger text-white',
    missing: 'h-[22px] border-[1.5px] border-dashed border-missing text-missing-fg',
    satisfied: 'h-6 border border-border-strong text-fg-muted',
    refused: 'h-6 bg-bg-muted text-fg-muted',
  }[status]
  return (
    <span className={`inline-flex items-center rounded-sm px-2 text-[12px] font-semibold whitespace-nowrap ${style}`}>
      {label}
    </span>
  )
}

const PLACEHOLDER = /(\[[^\][\n]{2,80}\])/g

/** Text with its [PLACEHOLDERS] shown as tokens. */
export function WithPlaceholders({ text }: { text: string }) {
  const parts = text.split(PLACEHOLDER)
  return <>{parts.map((part, i) => (i % 2 ? <PlaceholderToken key={i}>{part}</PlaceholderToken> : part))}</>
}
