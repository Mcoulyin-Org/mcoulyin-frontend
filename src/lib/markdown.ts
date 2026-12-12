// The little Markdown the agent writes in answers and drafts: headings, paragraphs, bullet lists
// (one level of nesting), and **bold** inside lines. Parsed line by line, so a bold line followed
// by its bullets without a blank line between still gives a paragraph then a list.

export type MarkdownBlock =
  | { type: 'heading'; level: number; text: string }
  | { type: 'paragraph'; lines: string[] }
  | { type: 'list'; items: { text: string; depth: 0 | 1 }[] }

const BULLET = /^(\s*)[-*•]\s+/
const HEADING = /^(#{1,6})\s+(.*)$/

function indentOf(line: string): number {
  return (line.match(/^\s*/)?.[0] ?? '').replace(/\t/g, '    ').length
}

/** The blocks of a Markdown text. A blank line ends a paragraph or a list. */
export function parseBlocks(text: string): MarkdownBlock[] {
  const blocks: MarkdownBlock[] = []
  let current: MarkdownBlock | null = null
  for (const raw of text.split('\n')) {
    const line = raw.trimEnd()
    if (!line.trim()) {
      current = null
      continue
    }
    const heading = line.trim().match(HEADING)
    const bullet = line.match(BULLET)
    if (heading) {
      blocks.push({ type: 'heading', level: heading[1].length, text: heading[2].trim() })
      current = null
    } else if (bullet) {
      const item = { text: line.slice(bullet[0].length).trim(), depth: (indentOf(line) >= 2 ? 1 : 0) as 0 | 1 }
      if (current?.type === 'list') current.items.push(item)
      else blocks.push((current = { type: 'list', items: [item] }))
    } else if (current?.type === 'list' && indentOf(line) >= 2) {
      // An indented line under a bullet continues that item.
      current.items[current.items.length - 1].text += ` ${line.trim()}`
    } else if (current?.type === 'paragraph') {
      current.lines.push(line.trim())
    } else {
      blocks.push((current = { type: 'paragraph', lines: [line.trim()] }))
    }
  }
  return blocks
}

/** A heading the reader parsed from the document, without its Markdown emphasis: "**Article 7**". */
export function plainText(text: string): string {
  return text.replace(/(\*\*|__)(.+?)\1/g, '$2').replace(/^#+\s+/, '').trim()
}

/** A Markdown text as one plain line, for previews: no emphasis, headings or bullet marks. */
export function markdownPreview(text: string): string {
  return parseBlocks(text)
    .map((b) => (b.type === 'list' ? b.items.map((i) => i.text).join(' · ') : b.type === 'heading' ? b.text : b.lines.join(' ')))
    .map(plainText)
    .join(' ')
}
