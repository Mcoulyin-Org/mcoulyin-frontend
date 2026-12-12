// A draft as a PDF: the Markdown laid out as a printable page in a hidden frame, then the
// browser's print dialog, where "Save as PDF" writes the file. The browser shapes Arabic and lays
// out RTL itself, the text stays selectable, and no PDF library ships in the bundle. Inline
// references print as the back-end wrote them, e.g. "(Décret exécutif n° 19-379, art. 5)".

import type { Language } from '../api/types'
import { parseBlocks } from './markdown'

function escape(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
}

/** One line of Markdown as HTML: **bold** when paired, [PLACEHOLDERS] still to fill marked. */
function inline(text: string): string {
  const paired = (text.match(/\*\*/g)?.length ?? 0) % 2 === 0
  let html = escape(text)
  if (paired) html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  return html.replace(/\[[^\][\n]{2,80}\]/g, '<mark>$&</mark>')
}

function body(markdown: string): string {
  return parseBlocks(markdown)
    .map((block) => {
      if (block.type === 'heading') return block.level === 1 ? `<h1>${inline(block.text)}</h1>` : `<h2>${inline(block.text)}</h2>`
      if (block.type === 'list')
        return `<ul>${block.items.map((item) => `<li${item.depth ? ' class="sub"' : ''}>${inline(item.text)}</li>`).join('')}</ul>`
      return `<p>${block.lines.map(inline).join('<br>')}</p>`
    })
    .join('\n')
}

const STYLE = `
  @page { size: A4; margin: 22mm 20mm; }
  html { background: #fff; color: #111; }
  body { margin: 0; font: 11.5pt/1.65 'Noto Serif', Georgia, serif; }
  body:lang(ar) { font-family: 'Noto Naskh Arabic', 'Noto Serif', serif; font-size: 12.5pt; line-height: 1.9; }
  h1 { font-size: 17pt; line-height: 1.3; margin: 0 0 14pt; text-align: center; }
  h2 { font-size: 12.5pt; margin: 16pt 0 6pt; break-after: avoid; }
  p { margin: 0 0 8pt; }
  ul { margin: 0 0 8pt; padding-inline-start: 18pt; }
  li.sub { margin-inline-start: 14pt; list-style: circle; }
  strong { font-weight: 600; }
  mark { background: none; color: inherit; border-bottom: 1px dashed #888; }
  p, li { orphans: 3; widows: 3; }
`

/** Open the print dialog for a draft, its suggested file name from `title`. */
export function downloadDraftPdf({ title, markdown, language }: { title: string; markdown: string; language: Language }) {
  const frame = document.createElement('iframe')
  frame.setAttribute('aria-hidden', 'true')
  frame.style.cssText = 'position:fixed;inset-inline-start:-10000px;top:0;width:210mm;height:297mm;border:0;visibility:hidden'
  document.body.appendChild(frame)
  const doc = frame.contentDocument
  const win = frame.contentWindow
  if (!doc || !win) return frame.remove()

  // The same web fonts as the app (index.html), so the PDF looks like the draft on screen.
  const fonts = [...document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"][href*="fonts.googleapis"]')]
    .map((link) => `<link rel="stylesheet" href="${escape(link.href)}">`)
    .join('')
  doc.open()
  doc.write(
    `<!doctype html><html lang="${language}" dir="${language === 'ar' ? 'rtl' : 'ltr'}"><head><meta charset="utf-8">` +
      `<title>${escape(title)}</title>${fonts}<style>${STYLE}</style></head><body>${body(markdown)}</body></html>`,
  )
  doc.close()

  // Browsers name the saved PDF after the top page's title, so it carries the draft's title while
  // the dialog is open.
  const pageTitle = document.title
  let done = false
  const cleanup = () => {
    if (done) return
    done = true
    document.title = pageTitle
    frame.remove()
  }
  const print = () => {
    document.title = title
    win.addEventListener('afterprint', () => setTimeout(cleanup, 0), { once: true })
    win.focus()
    win.print()
    // Some browsers return from print() without an afterprint event: clean up later anyway.
    setTimeout(cleanup, 60_000)
  }
  // Wait for the fonts (a slow network shouldn't block the PDF for long).
  Promise.race([doc.fonts.ready, new Promise((resolve) => setTimeout(resolve, 2500))]).then(print, print)
}
