// Answer or draft text with its inline references turned into citation markers.

import { Fragment } from 'react'
import type { Citation, Language } from '../api/types'
import { segment, type Source } from '../lib/citations'
import { parseBlocks } from '../lib/markdown'
import { CitationChip, WithPlaceholders, type PlaceholderEdit } from './ui'

export interface CiteContext {
  citations: Citation[]
  passages: string[]
  numbering: Map<string, number> // shared by every paragraph of one answer
  activeId: string | null
  onOpen: (source: Source) => void
  label: string
  language: Language
  /** A draft's placeholders, filled in place (scenario tree and draft editor). */
  placeholders?: PlaceholderEdit
}

export function CitedText({ text, ctx }: { text: string; ctx: CiteContext }) {
  const parts = segment(text, ctx.citations, ctx.passages, ctx.numbering)
  // **bold** as the agent writes it; an unpaired ** stays as typed. A bold run can span a citation.
  const paired = (text.match(/\*\*/g)?.length ?? 0) % 2 === 0
  const runs = parts.reduce<{ bold: boolean; out: { text: string; bold: boolean }[][] }>(
    (acc, part) => {
      const chunks = part.type === 'text' ? (paired ? part.text.split('**') : [part.text]) : []
      const out = chunks.map((chunk, j) => {
        if (j > 0) acc.bold = !acc.bold
        return { text: chunk, bold: acc.bold }
      })
      acc.out.push(out)
      return acc
    },
    { bold: false, out: [] },
  ).out
  return (
    <>
      {parts.map((part, i) =>
        part.type === 'text' ? (
          <Fragment key={i}>
            {runs[i].map((run, j) =>
              !run.text ? null : run.bold ? (
                <strong key={j} className="font-semibold">
                  <WithPlaceholders text={run.text} edit={ctx.placeholders} />
                </strong>
              ) : (
                <WithPlaceholders key={j} text={run.text} edit={ctx.placeholders} />
              ),
            )}
          </Fragment>
        ) : (
          <CitationChip
            key={i}
            sources={part.sources}
            activeId={ctx.activeId}
            onOpen={ctx.onOpen}
            label={ctx.label}
            language={ctx.language}
          />
        ),
      )}
    </>
  )
}

/** A Markdown draft, kept to what the drafting agent writes: headings, paragraphs, lists. */
export function CitedMarkdown({ text, ctx }: { text: string; ctx: CiteContext }) {
  return (
    <>
      {parseBlocks(text).map((block, i) => {
        if (block.type === 'heading')
          return block.level === 1 ? (
            <h2 key={i} className="mb-5 text-[22px] leading-8 font-semibold">
              <CitedText text={block.text} ctx={ctx} />
            </h2>
          ) : (
            <h3 key={i} className="mt-6 mb-2 font-semibold">
              <CitedText text={block.text} ctx={ctx} />
            </h3>
          )
        if (block.type === 'list')
          return (
            <ul key={i} className="mb-3 list-disc ps-6">
              {block.items.map((item, j) => (
                <li key={j} className={item.depth ? 'ms-5 list-[circle]' : undefined}>
                  <CitedText text={item.text} ctx={ctx} />
                </li>
              ))}
            </ul>
          )
        return (
          <p key={i} className="mb-3">
            {block.lines.map((line, j) => (
              <span key={j}>
                {j > 0 && <br />}
                <CitedText text={line} ctx={ctx} />
              </span>
            ))}
          </p>
        )
      })}
    </>
  )
}
