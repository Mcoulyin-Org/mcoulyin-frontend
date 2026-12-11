// The little Markdown the agent writes in answers and drafts: bullet lists.

const BULLET = /^\s*[-*•]\s+/

/** A block whose first line is a Markdown bullet ("- ", "* ", "*   "). */
export function isList(block: string): boolean {
  return BULLET.test(block)
}

/** A list block's items; a line without a bullet continues the item before it. */
export function listItems(block: string): string[] {
  const items: string[] = []
  for (const line of block.split('\n')) {
    if (BULLET.test(line) || !items.length) items.push(line.replace(BULLET, ''))
    else items[items.length - 1] += ` ${line.trim()}`
  }
  return items
}

/** A heading the reader parsed from the document, without its Markdown emphasis: "**Article 7**". */
export function plainText(text: string): string {
  return text.replace(/(\*\*|__)(.+?)\1/g, '$2').replace(/^#+\s+/, '').trim()
}
