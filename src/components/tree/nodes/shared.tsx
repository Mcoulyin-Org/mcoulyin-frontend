// Shared UI primitives (handles and citation chips) for scenario tree nodes.

import { Handle } from '@xyflow/react'
import type { Citation, Language } from '../../../api/types'
import type { Source } from '../../../lib/citations'
import { CitationChip } from '../../ui'
import { buildSources, handlePositions } from './nodeHelpers'

export function NodeHandles({
  language,
  showTarget = true,
  showSource = true,
}: {
  language: Language
  showTarget?: boolean
  showSource?: boolean
}) {
  const pos = handlePositions(language)
  return (
    <>
      {showTarget && <Handle type="target" position={pos.target} isConnectable={false} />}
      {showSource && <Handle type="source" position={pos.source} isConnectable={false} />}
    </>
  )
}

export function NodeCitationChips({
  citations,
  passages,
  language,
  activeSourceId,
  onOpenSource,
  sourceLabel,
}: {
  citations: Citation[]
  passages: string[]
  language: Language
  activeSourceId?: string | null
  onOpenSource?: (source: Source) => void
  sourceLabel: string
}) {
  if (!citations.length) return null
  const sources = buildSources(citations, passages)
  const open = onOpenSource ?? (() => {})
  return (
    <div
      className="mt-2 flex flex-wrap items-center gap-1"
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      {sources.map((src) => (
        <CitationChip
          key={`${src.citation.text}|${src.citation.article}`}
          sources={[src]}
          activeId={activeSourceId ?? null}
          onOpen={open}
          label={sourceLabel}
          language={language}
        />
      ))}
    </div>
  )
}
