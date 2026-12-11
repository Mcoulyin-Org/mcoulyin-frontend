// Small shared pieces: the logo, citation markers, placeholder tokens, finding tags, spinner.

import type { ReactNode } from 'react'
import type { FindingStatus } from '../api/types'
import { APP_NAME } from '../config'
import { formatCitation, type Source } from '../lib/citations'

/** The mark (Design.md §2.2): an ink square holding م. The final logo swaps this file only. */
export function Logo({ size = 32 }: { size?: number }) {
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center bg-ink text-white"
      style={{
        width: size,
        height: size,
        borderRadius: size < 20 ? 4 : 8,
        fontFamily: "'Noto Naskh Arabic', serif",
        fontWeight: 600,
        fontSize: size * 0.56,
        lineHeight: 1,
        paddingBottom: size * 0.12,
      }}
    >
      م
    </span>
  )
}

export function Wordmark() {
  return (
    <span className="flex items-center gap-2.5">
      <Logo />
      <span className="text-[20px] font-medium">{APP_NAME}</span>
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
}: {
  source: Source
  active: boolean
  onOpen: (source: Source) => void
  label: string
}) {
  const citeLang = /[؀-ۿ]/.test(source.citation.text) ? 'ar' : 'fr'
  const ref = formatCitation(source.citation, citeLang)
  return (
    <button
      type="button"
      onClick={() => onOpen(source)}
      aria-label={`${label} ${source.n}${citeLang === 'ar' ? ': ' : ' : '}${ref}`}
      title={ref}
      className={`citation-marker mx-[2px] inline-flex h-[18px] min-w-[18px] -translate-y-[1px] items-center justify-center rounded-xs border px-1 align-middle text-[11px] leading-[18px] font-semibold transition-colors duration-[120ms] ${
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
  return (
    <>
      {parts.map((part, i) => (i % 2 ? <PlaceholderToken key={i}>{part}</PlaceholderToken> : part))}
    </>
  )
}
