// What a leaf or a finding leads to, on the same branch: a draft or a document check for an
// answered scenario; questions about a finding, or a draft of the clause it calls for. The prompt
// each one runs is written in the language of the situation, as the agent answers in the language
// of what it is given.

import { FileCheck, FileText, MessageSquare, Pencil } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { COPY, type Lang } from '../../i18n'
import { ACCEPT, fileProblem } from '../../lib/files'
import { detectLang } from '../../lib/lang'
import * as T from '../../lib/tree'
import type { LeafAction } from '../../lib/useTree'

/** The copy for text the agent will read: in the situation's language, else the interface's. */
function promptCopy(text: string, lang: Lang) {
  return COPY[detectLang(text) ?? lang].tree
}

export function LeafActions({
  tree,
  nodeId,
  lang,
  onAct,
  onOpenDraft,
}: {
  tree: T.Tree
  nodeId: string
  lang: Lang
  onAct: (nodeId: string, action: LeafAction) => void
  onOpenDraft?: (leafId: string) => void
}) {
  const t = COPY[lang]
  const fileInput = useRef<HTMLInputElement>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const node = tree.nodes[nodeId]
  const situation = T.situationOf(tree, nodeId)

  let actions: ReactNode = null
  if (node.kind === 'leaf' && node.status === 'ready' && node.data.task === 'brief') {
    if (node.data.result?.trace.outcome !== 'answered' || !onOpenDraft) return null
    actions = (
      <Action
        icon={<FileText size={16} strokeWidth={1.6} />}
        label={t.tree.openDraft}
        hint={t.tree.openDraftHint}
        onClick={() => onOpenDraft(nodeId)}
      />
    )
  } else if (node.kind === 'leaf' && node.status === 'ready' && node.data.task === 'question') {
    if (node.data.result?.trace.outcome !== 'answered') return null
    const copy = promptCopy(situation, lang)
    const check = (file: File | undefined) => {
      if (!file) return
      const problem = fileProblem(file)
      if (problem) return setFileError(t[problem])
      setFileError(null)
      onAct(nodeId, { kind: 'check', prompt: copy.checkPrompt(situation), file })
    }
    actions = (
      <>
        <Action
          icon={<Pencil size={16} strokeWidth={1.6} />}
          label={t.tree.draftScenario}
          hint={t.tree.draftScenarioHint}
          onClick={() => onAct(nodeId, { kind: 'draft', prompt: copy.draftPrompt(situation) })}
        />
        <Action
          icon={<FileCheck size={16} strokeWidth={1.6} />}
          label={t.tree.checkScenario}
          hint={fileError ?? t.tree.checkScenarioHint}
          onClick={() => fileInput.current?.click()}
        />
        <input
          ref={fileInput}
          type="file"
          accept={ACCEPT}
          className="hidden"
          onChange={(e) => {
            check(e.target.files?.[0])
            e.target.value = ''
          }}
        />
      </>
    )
  } else if (node.kind === 'finding') {
    const { finding } = node.data
    const copy = promptCopy(`${finding.rule} ${finding.issue}`, lang)
    const fixable = finding.status === 'contradicted' || finding.status === 'missing'
    actions = (
      <>
        <Action
          icon={<MessageSquare size={16} strokeWidth={1.6} />}
          label={t.tree.askAbout}
          onClick={() => onAct(nodeId, { kind: 'ask' })}
        />
        {fixable && (
          <Action
            icon={<Pencil size={16} strokeWidth={1.6} />}
            label={t.tree.fixClause[finding.status as 'contradicted' | 'missing']}
            onClick={() =>
              onAct(nodeId, {
                kind: 'fix',
                prompt: copy.fixPrompt({
                  missing: finding.status === 'missing',
                  title: finding.clause?.title,
                  rule: finding.rule,
                  fix: finding.fix,
                  quote: finding.quote,
                }),
              })
            }
          />
        )}
      </>
    )
  }
  if (!actions) return null
  return (
    <div className="border-t border-border pt-4">
      <h2 className="mb-2.5 text-[14px] font-semibold">{t.tree.next}</h2>
      <div className="space-y-2">{actions}</div>
    </div>
  )
}

function Action({ icon, label, hint, onClick }: { icon: ReactNode; label: string; hint?: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-start gap-3 rounded-md border border-border bg-bg px-3.5 py-2.5 text-start transition-colors duration-150 hover:border-border-strong hover:bg-bg-muted"
    >
      <span className="mt-0.5 shrink-0 text-primary">{icon}</span>
      <span className="min-w-0">
        <span className="block text-small font-medium">{label}</span>
        {hint && <span className="block text-caption text-fg-muted">{hint}</span>}
      </span>
    </button>
  )
}
