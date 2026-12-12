// A plain, clickable outline of the tree. It holds the canvas's place until TreeCanvas lands, and
// the dev page uses it too. The active path reads strongest, other branches are muted.

import { COPY, type Lang } from '../../i18n'
import * as T from '../../lib/tree'

function label(node: T.TreeNode, lang: Lang): string {
  const t = COPY[lang]
  switch (node.kind) {
    case 'root':
      return node.data.text
    case 'question':
      return node.data?.text ?? '…'
    case 'answer':
      return node.data.answer
    case 'leaf':
      return t.historyAnswered[node.data.task]
    case 'finding':
      return node.data.finding.rule || node.data.finding.issue
  }
}

const MARK: Record<T.NodeKind, string> = { root: '', question: '', answer: '→', leaf: '★', finding: '!' }

export function TreeOutline({
  tree,
  lang,
  onSelect,
}: {
  tree: T.Tree
  lang: Lang
  onSelect: (id: string) => void
}) {
  const onPath = T.activePath(tree)
  const render = (id: string) => {
    const node = tree.nodes[id]
    const active = tree.activeId === id
    return (
      <li key={id}>
        <button
          type="button"
          onClick={() => onSelect(id)}
          aria-current={active ? 'step' : undefined}
          className={`max-w-full rounded-[6px] px-1.5 py-0.5 text-start text-small transition-colors duration-150 hover:bg-bg-muted ${
            active ? 'bg-primary-tint text-primary' : onPath.has(id) ? 'font-medium text-fg' : 'text-fg-muted'
          } ${node.status === 'error' ? 'underline decoration-dashed' : ''}`}
        >
          {MARK[node.kind] && (
            // The answer arrow mirrors in Arabic (Design.md §6).
            <span aria-hidden className="me-1 inline-block rtl:-scale-x-100">
              {MARK[node.kind]}
            </span>
          )}
          <bdi>{label(node, lang)}</bdi>
        </button>
        {T.children(tree, id).length > 0 && (
          <ul className="ms-3 border-s border-border ps-2.5">{T.children(tree, id).map((c) => render(c.id))}</ul>
        )}
      </li>
    )
  }
  return <ul aria-label={COPY[lang].tree.canvas}>{render(tree.rootId)}</ul>
}
