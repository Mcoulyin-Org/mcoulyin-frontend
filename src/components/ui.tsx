// Small shared pieces: the logo, citation markers, placeholder tokens, finding tags, spinner.

import { Check, Copy } from 'lucide-react'
import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import type { FindingStatus, Language } from '../api/types'
import { APP_NAME } from '../config'
import { formatCitation, shortCitation, type Source } from '../lib/citations'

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

/**
 * The official wordmark: the mark, then the name drawn as letters. `collapsed` fades the letters
 * out, leaving the mark where it was (the folded side bar). The name stays readable to screen
 * readers through APP_NAME.
 */
export function Wordmark({ height = 40, collapsed = false }: { height?: number; collapsed?: boolean }) {
  return (
    <svg
      role="img"
      aria-label={APP_NAME}
      height={height}
      width={(height * 164) / 44}
      viewBox="0 0 164 44"
      fill="none"
      className="block shrink-0 text-fg"
    >
      <g>
        <path
          d="M31.7182 24.4268C31.7182 24.4268 37.1592 29.3006 37.4227 29.9014C37.6861 30.5021 37.7538 30.9887 37.6246 31.673C37.4821 32.4277 37.1935 32.8387 36.6494 33.3834C36.5347 33.4983 36.4666 33.5594 36.3398 33.6608C35.7393 34.1416 35.2978 34.3659 34.5313 34.4473C33.632 34.5429 32.5608 34.127 32.2899 33.8672C32.019 33.6073 26.5848 28.3907 26.5848 28.3907"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="var(--color-primary)"
        />
        <path
          d="M30.6817 9.62826L33.2642 12.1752C35.7004 14.5778 35.7174 18.4902 33.3022 20.9138L23.2309 31.0198C20.8156 33.4434 16.8827 33.4603 14.4465 31.0576L11.864 28.5107C9.4278 26.108 9.41078 22.1956 11.826 19.7721L21.8974 9.6661C24.3126 7.24253 28.2455 7.22559 30.6817 9.62826Z"
          strokeWidth="3.5"
          stroke="var(--color-primary)"
        />
      </g>
      <g className={`transition-opacity duration-200 ${collapsed ? 'opacity-0' : 'opacity-100'}`}>
        <path
          d="M59.5133 33.5335C57.4225 33.5335 55.5811 33.0839 53.9891 32.1848C52.4162 31.2665 51.1886 30.0039 50.3063 28.397C49.4239 26.79 48.9828 24.9344 48.9828 22.83C48.9828 20.7448 49.4239 18.9178 50.3063 17.3491C51.1886 15.7613 52.4066 14.5274 53.9603 13.6474C55.5332 12.7483 57.317 12.2987 59.3119 12.2987C61.3451 12.2987 63.1385 12.7483 64.6922 13.6474C66.2651 14.5274 67.4927 15.7613 68.375 17.3491C69.2574 18.937 69.6985 20.7735 69.6985 22.8587C69.6985 24.2552 69.4684 25.5752 69.008 26.8187C68.5477 28.0431 67.838 29.0857 66.8789 29.9465C65.9198 30.8074 64.6731 31.4291 63.1385 31.8118L59.5133 33.5335ZM59.3119 30.6352C60.6162 30.6352 61.7575 30.3196 62.7357 29.6883C63.7332 29.0378 64.51 28.1196 65.0663 26.9335C65.6225 25.7474 65.9007 24.37 65.9007 22.8013C65.9007 21.3091 65.6225 20.0083 65.0663 18.8987C64.5292 17.77 63.7619 16.8996 62.7645 16.2874C61.7863 15.6561 60.6354 15.3404 59.3119 15.3404C58.0076 15.3404 56.8567 15.6561 55.8592 16.2874C54.881 16.8996 54.1233 17.7604 53.5863 18.87C53.0492 19.9796 52.7807 21.29 52.7807 22.8013C52.7807 24.3891 53.0492 25.7761 53.5863 26.9622C54.1425 28.1291 54.9098 29.0378 55.888 29.6883C56.8854 30.3196 58.0267 30.6352 59.3119 30.6352ZM59.5133 33.5335L59.3407 30.9509L70.6768 30.2909V33.2465C69.4684 33.2465 68.4038 33.2561 67.4831 33.2752C66.5816 33.3135 65.728 33.3517 64.9224 33.39C64.136 33.4283 63.3112 33.457 62.448 33.4761C61.5849 33.5144 60.6066 33.5335 59.5133 33.5335ZM82.1477 33.2465C82.0518 32.8639 81.9751 32.4431 81.9175 31.9839C81.8791 31.5248 81.86 30.97 81.86 30.3196H81.7449V23.3752C81.7449 22.61 81.5243 22.0361 81.0831 21.6535C80.6611 21.2518 80.009 21.0509 79.1266 21.0509C78.2635 21.0509 77.5729 21.2135 77.0551 21.5387C76.5563 21.8448 76.2494 22.2944 76.1343 22.8874H72.6529C72.8064 21.5291 73.4586 20.4291 74.6094 19.5874C75.7603 18.7457 77.3044 18.3248 79.2417 18.3248C81.2558 18.3248 82.7807 18.7839 83.8165 19.7022C84.8522 20.6013 85.3701 21.9309 85.3701 23.6909V30.3196C85.3701 30.7787 85.3989 31.2474 85.4565 31.7257C85.5332 32.2039 85.6387 32.7109 85.7729 33.2465H82.1477ZM77.0551 33.5335C75.5781 33.5335 74.3984 33.17 73.5161 32.4431C72.6529 31.697 72.2214 30.7022 72.2214 29.4587C72.2214 28.1196 72.7105 27.0578 73.6887 26.2735C74.667 25.4891 76.048 24.9631 77.8319 24.6952L82.4066 24.0065V26.3022L78.4361 26.9048C77.5729 27.0387 76.9208 27.2778 76.4796 27.6222C76.0576 27.9665 75.8466 28.4448 75.8466 29.057C75.8466 29.6118 76.048 30.0422 76.4508 30.3483C76.8536 30.6352 77.4099 30.7787 78.1196 30.7787C79.1554 30.7787 80.0186 30.5204 80.7091 30.0039C81.3996 29.4874 81.7449 28.8561 81.7449 28.11L82.1477 30.3196C81.7641 31.3718 81.1311 32.1752 80.2487 32.73C79.3856 33.2657 78.321 33.5335 77.0551 33.5335ZM89.0419 33.2465V18.6118H92.5809V22.0552H92.6672V33.2465H89.0419ZM99.3423 33.2465V24.0065C99.3423 23.1074 99.1121 22.4283 98.6517 21.9691C98.1914 21.51 97.52 21.2804 96.6377 21.2804C95.8704 21.2804 95.1799 21.4526 94.5661 21.797C93.9715 22.1413 93.5016 22.6196 93.1563 23.2318C92.8302 23.8439 92.6672 24.5518 92.6672 25.3552L92.2931 21.8544C92.7919 20.7831 93.5207 19.9317 94.4798 19.3004C95.4389 18.65 96.5898 18.3248 97.9324 18.3248C99.5245 18.3248 100.762 18.7744 101.644 19.6735C102.546 20.5726 102.996 21.7683 102.996 23.2604V33.2465H99.3423ZM145.603 33.2465V18.6118H149.142V22.0552H149.228V33.2465H145.603ZM155.903 33.2465V24.0065C155.903 23.1074 155.673 22.4283 155.213 21.9691C154.752 21.51 154.081 21.2804 153.199 21.2804C152.431 21.2804 151.741 21.4526 151.127 21.797C150.532 22.1413 150.062 22.6196 149.717 23.2318C149.391 23.8439 149.228 24.5518 149.228 25.3552L148.854 21.8544C149.353 20.7831 150.082 19.9317 151.041 19.3004C152 18.65 153.151 18.3248 154.493 18.3248C156.085 18.3248 157.323 18.7744 158.205 19.6735C159.106 20.5726 159.557 21.7683 159.557 23.2604V33.2465H155.903Z"
          fill="currentColor"
        />
        <path
          d="M105.942 18.8987H109.298V33.2466H108.819C107.23 33.2466 105.942 31.9618 105.942 30.377V18.8987Z"
          fill="currentColor"
        />
        <path
          d="M141.907 29.8987V30.377C141.907 31.9618 140.618 33.2466 139.029 33.2466H108.819C107.23 33.2466 105.942 31.9618 105.942 30.377V29.8987H141.907Z"
          fill="currentColor"
        />
        <path
          d="M138.55 18.8987H141.907V30.377C141.907 31.9618 140.619 33.2466 139.029 33.2466H138.55V18.8987Z"
          fill="currentColor"
        />
        <path
          d="M124.164 23.203C126.018 23.203 127.521 21.7042 127.521 19.8552C127.521 18.0063 126.018 16.5074 124.164 16.5074C122.31 16.5074 120.807 18.0063 120.807 19.8552C120.807 21.7042 122.31 23.203 124.164 23.203Z"
          fill="var(--color-primary)"
        />
      </g>
    </svg>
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
/**
 * An inline source chip, as answer engines show them: the law's short name in a soft pill, so a
 * sourced sentence reads as sourced at a glance. A reference run with several sources shows the
 * first and "+n"; the Source panel lists them all.
 */
export function CitationChip({
  sources,
  activeId,
  onOpen,
  label,
  language,
}: {
  sources: Source[]
  activeId: string | null
  onOpen: (source: Source) => void
  label: string
  language: Language
}) {
  const [first] = sources
  const refs = sources.map((s) => formatCitation(s.citation, language))
  const active = sources.some((s) => !!s.passageId && s.passageId === activeId)
  const more = sources.length - 1
  return (
    <button
      type="button"
      onClick={() => onOpen(first)}
      aria-label={`${label}${language === 'ar' ? ': ' : ' : '}${refs.join(language === 'ar' ? ' ؛ ' : ' ; ')}`}
      title={refs.join('\n')}
      className={`ms-1.5 me-0.5 inline-flex max-w-full -translate-y-px items-center gap-1 rounded-full px-2 py-px align-middle text-[12px] leading-[18px] font-medium whitespace-nowrap transition-colors duration-150 ${
        active ? 'bg-primary-bg text-on-primary' : 'bg-bg-muted text-fg-muted hover:bg-bg-active hover:text-fg'
      }`}
    >
      <bdi className="truncate">{shortCitation(first.citation, language)}</bdi>
      {more > 0 && <span className={active ? '' : 'text-fg-muted/80'}>+{more}</span>}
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
    satisfied: 'h-6 border border-primary-border/60 bg-primary-tint/50 text-primary',
    refused: 'h-6 bg-bg-muted text-fg-muted',
  }[status]
  return (
    <span className={`inline-flex items-center rounded-sm px-2 text-[12px] font-semibold whitespace-nowrap ${style}`}>
      {label}
    </span>
  )
}

const PLACEHOLDER = /(\[[^\][\n]{2,80}\])/g

/** What a draft's placeholders are filled with, by token, and how to change one in place. */
export interface PlaceholderEdit {
  values: Record<string, string>
  onChange: (token: string, value: string) => void
  hint: string // "Cliquer pour compléter"
}

/** Text with its [PLACEHOLDERS] shown as tokens; given `edit`, each one is filled in place. */
export function WithPlaceholders({ text, edit }: { text: string; edit?: PlaceholderEdit }) {
  const parts = text.split(PLACEHOLDER)
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 0 ? (
          part
        ) : edit ? (
          <EditablePlaceholder key={i} token={part} edit={edit} />
        ) : (
          <PlaceholderToken key={i}>{part}</PlaceholderToken>
        ),
      )}
    </>
  )
}

/**
 * A placeholder the user fills where it stands in the draft: a click turns it into a field the
 * width of its text; Enter or a click elsewhere keeps the value, Escape drops the change. Once
 * filled it reads as text, underlined so it can be changed again; emptied, the token comes back.
 */
function EditablePlaceholder({ token, edit }: { token: string; edit: PlaceholderEdit }) {
  const value = edit.values[token]?.trim() ?? ''
  const [editing, setEditing] = useState<string | null>(null)
  const cancelled = useRef(false)
  if (editing !== null) {
    const done = () => {
      if (!cancelled.current) edit.onChange(token, editing)
      cancelled.current = false
      setEditing(null)
    }
    return (
      <input
        autoFocus
        value={editing}
        size={Math.max(editing.length, token.length - 2, 4)}
        placeholder={token.slice(1, -1)}
        aria-label={token}
        dir="auto"
        onChange={(e) => setEditing(e.target.value)}
        onBlur={done}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
          if (e.key === 'Escape') {
            cancelled.current = true
            e.currentTarget.blur()
          }
        }}
        className="mx-px inline rounded-[4px] border border-primary-border bg-bg px-1 align-baseline [font:inherit] text-fg ring-2 ring-primary-tint outline-none placeholder:text-fg-muted"
      />
    )
  }
  return (
    <button
      type="button"
      onClick={() => setEditing(value)}
      title={edit.hint}
      aria-label={`${token} — ${value || edit.hint}`}
      className={`inline cursor-text rounded-[4px] text-start [font:inherit] transition-colors duration-150 ${
        value
          ? 'underline decoration-primary/50 decoration-dashed underline-offset-4 hover:bg-primary-tint'
          : 'hover:ring-1 hover:ring-primary-border'
      }`}
    >
      {value ? <bdi>{value}</bdi> : <PlaceholderToken>{token}</PlaceholderToken>}
    </button>
  )
}

/** Copy text to the clipboard with a brief confirmation state. */
export function CopyButton({
  text,
  label,
  copiedLabel,
  compact = false,
  className = '',
  onCopied,
}: {
  text: string
  label: string
  copiedLabel: string
  compact?: boolean
  className?: string
  onCopied?: () => void
}) {
  const [copied, setCopied] = useState(false)
  const timer = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    }
  }, [])

  const handleCopy = async (event: ReactMouseEvent<HTMLButtonElement>) => {
    event.stopPropagation()
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const area = document.createElement('textarea')
      area.value = text
      area.setAttribute('readonly', '')
      area.style.position = 'fixed'
      area.style.opacity = '0'
      document.body.appendChild(area)
      area.select()
      document.execCommand('copy')
      document.body.removeChild(area)
    }
    setCopied(true)
    if (timer.current !== null) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      setCopied(false)
      onCopied?.()
    }, 1500)
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? copiedLabel : label}
      title={copied ? copiedLabel : label}
      className={`inline-flex items-center gap-1.5 rounded-md text-[12px] font-medium transition-colors duration-150 active:scale-[0.95] ${
        compact ? 'size-6 justify-center' : 'h-7 px-2'
      } ${copied ? 'text-primary' : 'text-fg-muted hover:bg-bg-muted hover:text-fg'} ${className}`}
    >
      {copied ? (
        <Check size={compact ? 12 : 14} strokeWidth={2} />
      ) : (
        <Copy size={compact ? 12 : 14} strokeWidth={1.7} />
      )}
      {!compact && <span>{copied ? copiedLabel : label}</span>}
    </button>
  )
}

const ARABIC_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/

/**
 * Sent user message bubble: hovering on desktop or holding (~380ms) reveals a small copy icon
 * just outside the bottom edge of the bubble (bottom-right for Latin text, bottom-left for Arabic).
 */
export function UserMessageBubble({
  copyText,
  copyLabel,
  copiedLabel,
  className = '',
  children,
}: {
  copyText?: string
  copyLabel: string
  copiedLabel: string
  className?: string
  children: ReactNode
}) {
  const [revealed, setRevealed] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const holdTimer = useRef<number | null>(null)
  const startPos = useRef<{ x: number; y: number } | null>(null)
  const isArabic = !!copyText && ARABIC_RE.test(copyText)

  const clearHold = () => {
    if (holdTimer.current !== null) {
      window.clearTimeout(holdTimer.current)
      holdTimer.current = null
    }
    startPos.current = null
  }

  useEffect(() => clearHold, [])

  useEffect(() => {
    if (!revealed) return
    const onOutside = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setRevealed(false)
      }
    }
    document.addEventListener('pointerdown', onOutside)
    return () => document.removeEventListener('pointerdown', onOutside)
  }, [revealed])

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!copyText) return
    startPos.current = { x: event.clientX, y: event.clientY }
    holdTimer.current = window.setTimeout(() => {
      setRevealed(true)
      holdTimer.current = null
    }, 380)
  }

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!startPos.current) return
    if (Math.hypot(event.clientX - startPos.current.x, event.clientY - startPos.current.y) > 10) {
      clearHold()
    }
  }

  return (
    <div ref={containerRef} className={`group/bubble flex flex-col ${className}`}>
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={clearHold}
        onPointerCancel={clearHold}
        className="rounded-2xl border border-border bg-bg-elevated px-4 py-3 text-body whitespace-pre-wrap shadow-card"
      >
        {children}
      </div>
      {copyText && (
        <div
          className={`mt-1 flex transition-[opacity,transform] duration-150 ease-[var(--ease-atelier)] ${
            isArabic ? 'ltr:justify-start rtl:justify-end' : 'ltr:justify-end rtl:justify-start'
          } ${
            revealed
              ? 'pointer-events-auto translate-y-0 opacity-100'
              : 'pointer-events-none -translate-y-0.5 opacity-0 group-focus-within/bubble:pointer-events-auto group-focus-within/bubble:translate-y-0 group-focus-within/bubble:opacity-100 md:group-hover/bubble:pointer-events-auto md:group-hover/bubble:translate-y-0 md:group-hover/bubble:opacity-100'
          }`}
        >
          <CopyButton
            text={copyText}
            label={copyLabel}
            copiedLabel={copiedLabel}
            compact
            onCopied={() => setRevealed(false)}
          />
        </div>
      )}
    </div>
  )
}
