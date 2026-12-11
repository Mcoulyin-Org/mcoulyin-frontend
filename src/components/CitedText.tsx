// Answer or draft text with its inline references turned into citation markers.

import { Fragment } from 'react'
import type { Citation, Language } from '../api/types'
import { segment, type Source } from '../lib/citations'
import { isList, listItems } from '../lib/markdown'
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
                  <WithPlaceholders text={run.text} />
                </strong>
              ) : (
                <WithPlaceholders key={j} text={run.text} />
              ),
            )}
          </Fragment>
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
        if (isList(block))
          return (
            <ul key={i} className="mb-3 list-disc ps-6">
              {listItems(block).map((item, j) => (
                <li key={j}>
                  <CitedText text={item} ctx={ctx} />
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
