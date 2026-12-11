// Turn the back-end's inline references into citation markers.
//
// The back-end writes citations from passage metadata (never model text) as one parenthesis per
// run: "(Loi n° 25-9001, art. 5 ; Décret exécutif n° 25-9002, art. 3)" in French,
// "(القانون رقم 25-9001، المادة 5 ؛ …)" in Arabic (separator " ؛ "). Each reference becomes a
// numbered marker that opens its passage.

import type { Citation } from '../api/types'

export interface Source {
  n: number // 1-based marker number
  citation: Citation
  passageId: string | null // the passage the marker opens
}

export type Segment = { type: 'text'; text: string } | { type: 'cite'; sources: Source[] }

const REF_RUN = /\s?\(([^()]+)\)/g
const ARTICLE = /^(.+?)(?:, |، )(?:art\. (.+)|المادة (.+))$/
const AR_ORDINALS: Record<string, string> = { الأولى: '1' }
// The back-end's _AR_SUFFIXES (answer.py), reversed
const AR_SUFFIXES: Record<string, string> = {
  مكرر: 'bis',
  'مكرر 2': 'ter',
  'مكرر 3': 'quater',
  'مكرر 4': 'quinquies',
}
const FR_TO_AR_SUFFIXES: Record<string, string> = Object.fromEntries(
  Object.entries(AR_SUFFIXES).map(([ar, fr]) => [fr, ar]),
)

/** Format a citation for display/inline matching in French or Arabic. */
export function formatCitation(citation: Citation, lang: 'fr' | 'ar'): string {
  if (lang === 'ar') {
    if (citation.article === '1') return `${citation.text}، المادة الأولى`
    const [num, ...rest] = citation.article.trim().split(' ')
    const suffix = rest.join(' ')
    const arArticle = suffix ? `${num} ${FR_TO_AR_SUFFIXES[suffix] ?? suffix}` : num
    return `${citation.text}، المادة ${arArticle}`
  }
  const frArticle = citation.article === '1' ? '1er' : citation.article
  return `${citation.text}, art. ${frArticle}`
}

/** A chip-sized reference: "Décret exécutif 19-379, art. 16" (drops "n°" / "رقم"). */
export function shortCitation(citation: Citation, lang: 'fr' | 'ar'): string {
  const text = citation.text.replace(/\s+n°\s*/, ' ').replace(/\s+رقم\s+/, ' ')
  return formatCitation({ ...citation, text }, lang)
}

/** Join multiple citations as an inline reference run matching `segment()`. */
export function formatRefs(citations: Citation[], lang: 'fr' | 'ar'): string {
  return citations.map((c) => formatCitation(c, lang)).join(lang === 'ar' ? ' ؛ ' : ' ; ')
}

/** "art. 1er" → "1", "art. 12 bis" → "12 bis", "المادة 12 مكرر" → "12 bis". */
function articleNumber(fr: string | undefined, ar: string | undefined): string {
  if (fr) return fr.replace(/^1er$/, '1')
  const raw = (ar ?? '').trim()
  if (AR_ORDINALS[raw]) return AR_ORDINALS[raw]
  const [number, ...rest] = raw.split(' ')
  const suffix = rest.join(' ')
  return suffix ? `${number} ${AR_SUFFIXES[suffix] ?? suffix}` : number
}

/** "12 bis" → "art12bis", matching the passage ID's article key. */
export function articleKey(article: string): string {
  return `art${article.toLowerCase().replace(/\s+/g, '')}`
}

/** The cited passage among the record's passages: same text number and article. */
export function passageFor(citation: Citation, passages: string[]): string | null {
  const key = `.${articleKey(citation.article)}.`
  const number = citation.text.match(/\d{2}-\d+/)?.[0]
  const sameArticle = passages.filter((id) => id.includes(key))
  return (
    sameArticle.find((id) => (number ? id.includes(`-${number}.`) || id.includes(`-${number}~`) : false)) ??
    sameArticle[0] ??
    null
  )
}

/** Split an answer paragraph into text and citation markers, numbering sources in order. */
export function segment(
  text: string,
  citations: Citation[],
  passages: string[],
  numbering: Map<string, number>,
): Segment[] {
  const out: Segment[] = []
  let last = 0
  for (const run of text.matchAll(REF_RUN)) {
    const refs = run[1].split(/ ; | ؛ /).map((r) => r.trim())
    const sources: Source[] = []
    for (const ref of refs) {
      const found = ARTICLE.exec(ref)
      if (!found) continue
      const article = articleNumber(found[2], found[3])
      const citation =
        citations.find((c) => c.text === found[1] && c.article === article) ?? { text: found[1], article }
      const key = `${citation.text}|${citation.article}`
      if (!numbering.has(key)) numbering.set(key, numbering.size + 1)
      sources.push({ n: numbering.get(key)!, citation, passageId: passageFor(citation, passages) })
    }
    if (!sources.length || sources.length !== refs.length) continue // not a reference run
    out.push({ type: 'text', text: text.slice(last, run.index) })
    out.push({ type: 'cite', sources })
    last = run.index! + run[0].length
  }
  out.push({ type: 'text', text: text.slice(last) })
  return out.filter((s) => s.type === 'cite' || s.text)
}

/** Every source of a record, numbered as the markers are. */
export function sourceList(numbering: Map<string, number>, citations: Citation[], passages: string[]): Source[] {
  return [...numbering.entries()]
    .sort((a, b) => a[1] - b[1])
    .map(([key, n]) => {
      const [text, article] = key.split('|')
      const citation = citations.find((c) => c.text === text && c.article === article) ?? { text, article }
      return { n, citation, passageId: passageFor(citation, passages) }
    })
}
