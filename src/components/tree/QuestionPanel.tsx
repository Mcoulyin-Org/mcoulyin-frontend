// The question panel beside the canvas: the active question, its choices, why it matters (with its
// article), a free-text answer and "Answer now". Reopening an earlier question marks the answer on
// the active path; a different answer starts a sibling branch.

import { ArrowUp, Check, CircleDot, Download, PencilLine } from 'lucide-react'
import { useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react'
import { INTERVIEW_LIMITS } from '../../api/interview'
import { COPY, type Lang } from '../../i18n'
import { detectLang } from '../../lib/lang'
import * as T from '../../lib/tree'
import type { DraftResult } from '../../api/types'
import { finalDetail } from '../../lib/result'
import { CitedMarkdown, CitedText, type CiteContext } from '../CitedText'
import { downloadDraftPdf } from '../../lib/pdf'
import { AnswerBody } from '../Results'
import type { LeafAction } from '../../lib/useTree'
import { LeafActions } from './LeafActions'
import { ProgressSteps } from '../SidePanel'
import { TaskError } from '../TaskError'
import { FindingTag, Spinner } from '../ui'

type Focus =
  | { kind: 'question'; node: T.NodeOf<'question'>; number: number }
  | { kind: 'leaf'; node: T.NodeOf<'leaf'> }
  | { kind: 'start'; node: T.NodeOf<'root'> | T.NodeOf<'finding'> }

/** What the panel shows for the active node: an answer shows its question; a start, its first one. */
function focusOf(tree: T.Tree): Focus {
  const active = tree.nodes[tree.activeId]
  let node: T.TreeNode = active
  if (active.kind === 'answer' && active.parentId) node = tree.nodes[active.parentId]
  if (active.kind === 'root' || active.kind === 'finding') {
    const first = T.children(tree, active.id).find((n) => n.kind === 'question')
    if (!first) return { kind: 'start', node: active }
    node = first
  }
  if (node.kind === 'leaf') return { kind: 'leaf', node }
  if (node.kind === 'question') return { kind: 'question', node, number: T.pathTo(tree, node.id).length + 1 }
  return { kind: 'start', node: tree.nodes[tree.rootId] as T.NodeOf<'root'> }
}

export function QuestionPanel({
  tree,
  errors,
  lang,
  openPassageId,
  onAnswer,
  onAnswerNow,
  onRetry,
  onOpenPassage,
  onAct,
  onOpenDraft,
  onValues,
}: {
  tree: T.Tree
  errors: Record<string, Error>
  lang: Lang
  openPassageId: string | null
  onAnswer: (questionId: string, input: T.AnswerInput) => void
  onAnswerNow: (questionId: string) => void
  onRetry: (nodeId: string) => void
  onOpenPassage: (passageId: string) => void
  onAct: (nodeId: string, action: LeafAction) => void
  onOpenDraft?: (leafId: string) => void
  /** Keep what the user typed in a draft leaf's placeholder fields. */
  onValues?: (leafId: string, values: Record<string, string>) => void
}) {
  const t = COPY[lang]
  const focus = focusOf(tree)
  return (
    <aside
      aria-label={t.tree.panel}
      className="flex min-h-0 w-full shrink-0 flex-col border-border bg-bg-subtle md:w-[360px] md:border-s"
    >
      <div className="flex-1 overflow-y-auto p-5" aria-live="polite">
        {focus.kind === 'question' ? (
          <QuestionView
            key={focus.node.id}
            tree={tree}
            node={focus.node}
            number={focus.number}
            error={errors[focus.node.id]}
            lang={lang}
            openPassageId={openPassageId}
            onAnswer={onAnswer}
            onAnswerNow={onAnswerNow}
            onRetry={onRetry}
            onOpenPassage={onOpenPassage}
          />
        ) : focus.kind === 'leaf' ? (
          <LeafView
            tree={tree}
            node={focus.node}
            error={errors[focus.node.id]}
            lang={lang}
            openPassageId={openPassageId}
            onRetry={onRetry}
            onOpenPassage={onOpenPassage}
            onValues={onValues}
            actions={
              <LeafActions
                key={focus.node.id}
                tree={tree}
                nodeId={focus.node.id}
                lang={lang}
                onAct={onAct}
                onOpenDraft={onOpenDraft}
              />
            }
          />
        ) : (
          <>
            <StartView node={focus.node} lang={lang} />
            <div className="mt-5">
              <LeafActions
                key={focus.node.id}
                tree={tree}
                nodeId={focus.node.id}
                lang={lang}
                onAct={onAct}
                onOpenDraft={onOpenDraft}
              />
            </div>
          </>
        )}
      </div>
    </aside>
  )
}

function QuestionView({
  tree,
  node,
  number,
  error,
  lang,
  openPassageId,
  onAnswer,
  onAnswerNow,
  onRetry,
  onOpenPassage,
}: {
  tree: T.Tree
  node: T.NodeOf<'question'>
  number: number
  error: Error | undefined
  lang: Lang
  openPassageId: string | null
  onAnswer: (questionId: string, input: T.AnswerInput) => void
  onAnswerNow: (questionId: string) => void
  onRetry: (nodeId: string) => void
  onOpenPassage: (passageId: string) => void
}) {
  const t = COPY[lang]
  const [text, setText] = useState('')
  const [writing, setWriting] = useState(false)
  const header = (
    <p className="mb-2 text-caption text-fg-muted">{t.tree.questionOf(number, T.MAX_DEPTH)}</p>
  )

  if (node.status === 'error')
    return (
      <div>
        {header}
        <TaskError error={error ?? new Error(node.error)} lang={lang} onRetry={() => onRetry(node.id)} />
      </div>
    )
  if (node.status === 'pending' || !node.data)
    return (
      <div>
        {header}
        <p className="flex items-center gap-2 text-small text-fg-muted">
          <Spinner />
          {t.tree.thinking}
        </p>
      </div>
    )

  const question = node.data
  const language = detectLang(question.text) ?? lang
  const onPath = T.activePath(tree)
  const answers = T.children(tree, node.id).filter((n): n is T.NodeOf<'answer'> => n.kind === 'answer')
  // The answer on the active path; a question reopened by itself marks its latest answer.
  const chosen = answers.find((a) => onPath.has(a.id)) ?? (tree.activeId === node.id ? answers.at(-1) : undefined)
  const ownAnswer = chosen && !chosen.data.choiceId ? chosen.data.answer : null

  const submit = (event?: FormEvent) => {
    event?.preventDefault()
    if (!text.trim()) return
    onAnswer(node.id, { text })
    setText('')
    setWriting(false)
  }
  const onKey = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) submit(event)
    if (event.key === 'Escape' && question.choices.length) setWriting(false)
  }
  // The user can always answer in their own words: as the last option, which opens a field. A
  // question without choices opens it straight away.
  const editorOpen = writing || !question.choices.length

  return (
    <div className="space-y-5">
      <div>
        {header}
        <h2 className="text-[17px] leading-[26px] font-medium" lang={language} dir="auto">
          {question.text}
        </h2>
      </div>

      <ul className="space-y-2">
          {question.choices.map((choice) => {
            const isChosen = chosen?.data.choiceId === choice.id
            const explored = !isChosen && answers.some((a) => a.data.choiceId === choice.id)
            return (
              <li key={choice.id}>
                <button
                  type="button"
                  onClick={() => onAnswer(node.id, { choiceId: choice.id })}
                  aria-pressed={isChosen}
                  className={`flex min-h-11 w-full items-center gap-3 rounded-md border px-3.5 py-2 text-start text-body transition-colors duration-150 ${
                    isChosen
                      ? 'border-primary-border bg-primary-tint text-fg'
                      : 'border-border bg-bg hover:border-border-strong hover:bg-bg-muted'
                  }`}
                >
                  <span className="min-w-0 flex-1" lang={language} dir="auto">
                    {choice.label}
                  </span>
                  {isChosen && (
                    <span className="flex shrink-0 items-center gap-1 text-caption font-medium text-primary">
                      <Check size={14} strokeWidth={2} aria-hidden />
                      {t.tree.chosen}
                    </span>
                  )}
                  {explored && (
                    <span className="flex shrink-0 items-center gap-1 text-caption text-fg-muted">
                      <CircleDot size={13} strokeWidth={1.7} aria-hidden />
                      {t.tree.explored}
                    </span>
                  )}
                </button>
              </li>
            )
          })}
        <li>
          {editorOpen ? (
            <form
              onSubmit={submit}
              className="flex items-end gap-2 rounded-md border border-primary-border bg-bg p-2 ps-3.5 focus-within:border-primary"
            >
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={onKey}
                rows={2}
                autoFocus={writing}
                maxLength={INTERVIEW_LIMITS.answerChars}
                placeholder={t.tree.ownWords}
                aria-label={t.tree.writeAnswer}
                dir="auto"
                className="max-h-40 min-h-12 flex-1 resize-none bg-transparent py-1.5 text-body outline-none placeholder:text-fg-muted"
              />
              <button
                type="submit"
                disabled={!text.trim()}
                aria-label={t.tree.sendAnswer}
                className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary text-on-primary transition-colors duration-150 hover:bg-primary-hover disabled:bg-bg-muted disabled:text-fg-muted"
              >
                <ArrowUp size={18} strokeWidth={1.8} />
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setWriting(true)}
              aria-pressed={!!ownAnswer}
              className={`flex min-h-11 w-full items-center gap-3 rounded-md border px-3.5 py-2 text-start text-body transition-colors duration-150 ${
                ownAnswer
                  ? 'border-primary-border bg-primary-tint text-fg'
                  : 'border-dashed border-border-strong bg-bg text-fg-muted hover:bg-bg-muted hover:text-fg'
              }`}
            >
              <PencilLine size={16} strokeWidth={1.6} aria-hidden className="shrink-0" />
              <span className="min-w-0 flex-1">
                {ownAnswer ? (
                  <bdi className="font-medium">{ownAnswer}</bdi>
                ) : (
                  t.tree.writeAnswer
                )}
              </span>
              {ownAnswer && (
                <span className="flex shrink-0 items-center gap-1 text-caption font-medium text-primary">
                  <Check size={14} strokeWidth={2} aria-hidden />
                  {t.tree.chosen}
                </span>
              )}
            </button>
          )}
        </li>
      </ul>

      {question.why && (
        <div className="rounded-md border border-border bg-bg p-3.5">
          <p className="mb-1 text-caption font-medium text-fg-muted">{t.tree.why}</p>
          <p className="text-small" lang={language} dir="auto">
            <CitedText
              text={question.why}
              ctx={{
                citations: question.citations,
                passages: question.passages,
                numbering: new Map(),
                activeId: openPassageId,
                onOpen: (source) => source.passageId && onOpenPassage(source.passageId),
                label: t.source,
                language,
              }}
            />
          </p>
        </div>
      )}

      <div className="border-t border-border pt-4">
        <button
          type="button"
          onClick={() => onAnswerNow(node.id)}
          className="inline-flex h-9 items-center rounded-md border border-border-strong bg-bg px-4 text-small font-medium transition-colors duration-150 hover:bg-bg-subtle"
        >
          {t.tree.answerNow}
        </button>
        <p className="mt-2 text-caption text-fg-muted">{t.tree.answerNowHint}</p>
      </div>
    </div>
  )
}

function LeafView({
  tree,
  node,
  error,
  lang,
  openPassageId,
  onRetry,
  onOpenPassage,
  onValues,
  actions,
}: {
  tree: T.Tree
  node: T.NodeOf<'leaf'>
  error: Error | undefined
  lang: Lang
  openPassageId: string | null
  onRetry: (nodeId: string) => void
  onOpenPassage: (passageId: string) => void
  onValues?: (leafId: string, values: Record<string, string>) => void
  /** "Pour aller plus loin": shown above the facts and the answer. */
  actions: ReactNode
}) {
  const t = COPY[lang]
  const { facts, steps, result, task, reason } = node.data
  const findings = T.children(tree, node.id).filter((n) => n.kind === 'finding').length
  const outcome = result?.trace.outcome
  const ctx: CiteContext | null = result && {
    citations: result.record.citations,
    passages: result.record.passages,
    numbering: new Map(),
    activeId: openPassageId,
    onOpen: (source) => source.passageId && onOpenPassage(source.passageId),
    label: t.source,
    language: result.trace.language,
  }
  const draftResult = result && task === 'brief' ? finalDetail<DraftResult>(result) : null
  const draft = draftResult?.document ?? null
  const filled = draft ? T.fillPlaceholders(draft, node.data.values) : null
  return (
    <div className="space-y-5">
      <div>
        <p className="mb-2 text-caption text-fg-muted">{t.historyAnswered[task]}</p>
        {node.status === 'error' ? (
          <TaskError error={error ?? new Error(node.error)} lang={lang} onRetry={() => onRetry(node.id)} />
        ) : (
          <p className="flex items-center gap-2 text-small text-fg-muted">
            {node.status === 'pending' && <Spinner />}
            {node.status === 'pending'
              ? t.tree.leafRunning
              : outcome === 'refused'
                ? t.refusedHeader
                : outcome === 'fallback' || outcome === 'error'
                  ? t.fallbackHeader
                  : task === 'document'
                    ? t.tree.findingsCount(findings)
                    : t.grounded(new Set(result?.record.citations.map((c) => `${c.text}|${c.article}`)).size)}
          </p>
        )}
        {(reason === 'ungrounded' || reason === 'no_passages') && (
          <p className="mt-2 text-caption text-fg-muted">{t.tree.ungrounded}</p>
        )}
      </div>
      {steps.length > 0 && (
        <div>
          <h2 className="mb-2 text-[14px] font-semibold">{t.progress}</h2>
          <ProgressSteps steps={steps} running={node.status === 'pending'} kind={task} lang={lang} />
        </div>
      )}
      {actions}
      {task !== 'document' && (
        <div>
          <h2 className="mb-2 text-[14px] font-semibold">{t.tree.facts}</h2>
          {facts.length ? (
            <dl className="space-y-2.5">
              {facts.map((fact, i) => (
                <div key={i} className="text-small">
                  <dt className="text-fg-muted" dir="auto">
                    {fact.question}
                  </dt>
                  <dd className="font-medium" dir="auto">
                    {fact.answer}
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-small text-fg-muted">{t.tree.noFacts}</p>
          )}
        </div>
      )}
      {result && ctx && task !== 'document' && (
        <div className="text-body">
          <h2 className="mb-2 text-[14px] font-semibold">{task === 'brief' ? t.tree.draftResult : t.tree.answer}</h2>
          {outcome !== 'answered' ? (
            <p lang={result.trace.language} dir="auto">
              {result.record.answer}
            </p>
          ) : draft && filled ? (
            <>
              {onValues && draftResult && draftResult.placeholders.length > 0 && (
                <p className="mb-3 text-caption text-fg-muted">{t.fillPlaceholdersHint}</p>
              )}
              <div className="font-law" lang={result.trace.language} dir="auto">
                <CitedMarkdown
                  text={draft}
                  ctx={
                    onValues
                      ? {
                          ...ctx,
                          placeholders: {
                            values: node.data.values ?? {},
                            onChange: (token, value) => onValues(node.id, { ...node.data.values, [token]: value }),
                            hint: t.fillPlaceholder,
                          },
                        }
                      : ctx
                  }
                />
              </div>
              <div className="mt-4 border-t border-border pt-4">
                <button
                  type="button"
                  onClick={() =>
                    downloadDraftPdf({
                      title: draftResult?.doc_type || t.draftPane,
                      markdown: filled,
                      language: result.trace.language,
                    })
                  }
                  className="inline-flex h-9 items-center gap-2 rounded-md bg-primary-bg px-4 text-small font-medium text-on-primary transition-colors duration-150 hover:bg-primary-bg-hover active:scale-[0.98]"
                >
                  <Download size={15} strokeWidth={1.7} />
                  {t.downloadPdf}
                </button>
                <p className="mt-2 text-caption text-fg-muted">{t.downloadPdfHint}</p>
              </div>
            </>
          ) : (
            <AnswerBody result={result} ctx={ctx} />
          )}
        </div>
      )}
    </div>
  )
}

function StartView({ node, lang }: { node: T.NodeOf<'root'> | T.NodeOf<'finding'>; lang: Lang }) {
  const t = COPY[lang]
  if (node.kind === 'finding') {
    const { finding } = node.data
    return (
      <div className="space-y-2">
        <FindingTag status={finding.status} label={t.findings[finding.status]} />
        <h2 className="text-[15px] font-medium" dir="auto">
          {finding.rule}
        </h2>
        {finding.issue && (
          <p className="text-small" dir="auto">
            {finding.issue}
          </p>
        )}
      </div>
    )
  }
  return (
    <div>
      <p className="mb-2 text-caption text-fg-muted">{t.tree.situation}</p>
      <p className="text-body" dir="auto">
        {node.data.text}
      </p>
    </div>
  )
}
