// What the assistant shows once a task is done: an answer or a findings report. Drafts live in
// DraftWorkspace.

import type { Finding, TaskResult } from '../api/types'
import { COPY, type Lang } from '../i18n'
import { finalDetail } from '../lib/result'
import { CitedText, type CiteContext } from './CitedText'
import { isList, listItems, plainText } from '../lib/markdown'
import { FindingTag, WithPlaceholders } from './ui'

export function AnswerBody({ result, ctx }: { result: TaskResult; ctx: CiteContext }) {
  const paragraphs = result.record.answer.split(/\n{2,}/).filter((p) => p.trim())
  return (
    <div className="text-body-lg" lang={result.trace.language} dir={result.trace.language === 'ar' ? 'rtl' : 'ltr'}>
      {paragraphs.map((p, i) =>
        isList(p) ? (
          <ul key={i} className="mb-3.5 list-disc space-y-1 ps-6 last:mb-0">
            {listItems(p).map((item, j) => (
              <li key={j}>
                <CitedText text={item} ctx={ctx} />
              </li>
            ))}
          </ul>
        ) : (
          <p key={i} className="mb-3.5 last:mb-0">
            <CitedText text={p} ctx={ctx} />
          </p>
        ),
      )}
    </div>
  )
}

function FindingRow({ finding, lang, ctx }: { finding: Finding; lang: Lang; ctx: CiteContext }) {
  const t = COPY[lang]
  const refs = finding.citations.map((c) => `${c.text}, art. ${c.article === '1' ? '1er' : c.article}`).join(' ; ')
  return (
    <div className="grid grid-cols-[128px_1fr] gap-x-4 border-t border-border py-3.5">
      <div className="pt-0.5">
        <FindingTag status={finding.status} label={t.findings[finding.status]} />
      </div>
      <div className="min-w-0">
        <p className="text-[15px] leading-[22px] font-medium">
          {finding.status === 'satisfied' ? finding.rule : finding.issue} <CitedText text={`(${refs})`} ctx={ctx} />
        </p>
        {finding.clause && (
          <p className="mt-1 text-caption text-fg-muted">
            {finding.clause.id} · {plainText(finding.clause.title)}
            {finding.clause.page ? ` · p. ${finding.clause.page}` : ''}
          </p>
        )}
        {finding.quote && (
          <blockquote className="law mt-2 border-s-2 border-border-strong ps-3 text-fg-muted">
            {finding.quote}
          </blockquote>
        )}
        {finding.status !== 'satisfied' && (
          <>
            <p className="mt-2 text-small text-fg-muted">
              {t.rule} : {finding.rule}
            </p>
            {finding.fix && (
              <div className="mt-2 rounded-lg border border-border bg-bg-subtle px-3 py-2">
                <p className="mb-1 text-caption font-medium text-fg-muted">{t.proposedText}</p>
                <p className="law">
                  <WithPlaceholders text={finding.fix} />
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export function FindingsBody({ result, lang, ctx }: { result: TaskResult; lang: Lang; ctx: CiteContext }) {
  const t = COPY[lang]
  const findings = finalDetail<{ findings: Finding[] }>(result)?.findings ?? []
  const issues = findings.filter((f) => f.status !== 'satisfied')
  const ordered = [
    ...issues.filter((f) => f.status === 'contradicted'),
    ...issues.filter((f) => f.status === 'missing'),
  ]
  const met = findings.filter((f) => f.status === 'satisfied')
  return (
    <div>
      <p className="mb-3 text-body-lg">
        {t.issuesSummary(issues.length)} · {t.satisfiedCount(met.length)}
      </p>
      {ordered.map((f) => (
        <FindingRow key={f.requirement} finding={f} lang={lang} ctx={ctx} />
      ))}
      {met.length > 0 && (
        <details className="border-t border-border pt-3">
          <summary className="cursor-pointer text-small text-fg-muted">{t.satisfiedCount(met.length)}</summary>
          {met.map((f) => (
            <FindingRow key={f.requirement} finding={f} lang={lang} ctx={ctx} />
          ))}
        </details>
      )}
    </div>
  )
}
