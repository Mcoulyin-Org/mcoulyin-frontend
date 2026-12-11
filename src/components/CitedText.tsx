// Answer or draft text with its inline references turned into citation markers.

import { Fragment } from 'react'
import type { Citation, Language } from '../api/types'
import { segment, type Source } from '../lib/citations'
import { CitationMarker, WithPlaceholders } from './ui'

export interface CiteContext {
  citations: Citation[]
  passages: string[]
  numbering: Map<string, number> // shared by every paragraph of one answer
  activeId: string | null
  onOpen: (source: Source) => void
  label: string
  language: Language
}

export function CitedText({ text, ctx }: { text: string; ctx: CiteContext }) {
  const parts = segment(text, ctx.citations, ctx.passages, ctx.numbering)
  return (
    <>
      {parts.map((part, i) =>
        part.type === 'text' ? (
          <WithPlaceholders key={i} text={part.text} />
        ) : (
          <Fragment key={i}>
            {part.sources.map((source) => (
              <CitationMarker
                key={source.n}
                source={source}
                active={!!source.passageId && source.passageId === ctx.activeId}
                onOpen={ctx.onOpen}
                label={ctx.label}
                language={ctx.language}
              />
            ))}
          </Fragment>
        ),
      )}
    </>
  )
}

/** A Markdown draft, kept to what the drafting agent writes: headings, paragraphs, lists. */
export function CitedMarkdown({ text, ctx }: { text: string; ctx: CiteContext }) {
  const blocks = text.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean)
  return (
    <>
      {blocks.map((block, i) => {
        if (block.startsWith('# '))
          return (
            <h2 key={i} className="mb-5 text-[22px] leading-8 font-semibold">
              <CitedText text={block.slice(2)} ctx={ctx} />
            </h2>
          )
        if (block.startsWith('## '))
          return (
            <h3 key={i} className="mt-6 mb-2 font-semibold">
              <CitedText text={block.slice(3)} ctx={ctx} />
            </h3>
          )
        if (/^[-*] /m.test(block))
          return (
            <ul key={i} className="mb-3 list-disc ps-6">
              {block.split('\n').map((line, j) => (
                <li key={j}>
                  <CitedText text={line.replace(/^[-*] /, '')} ctx={ctx} />
                </li>
              ))}
            </ul>
          )
        return (
          <p key={i} className="mb-3">
            <CitedText text={block} ctx={ctx} />
          </p>
        )
      })}
    </>
  )
}
