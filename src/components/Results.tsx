// What the assistant shows once a task is done: an answer or a findings report. Drafts live in
// DraftWorkspace.

import type { Finding, TaskResult } from '../api/types'
import { COPY, type Lang } from '../i18n'
import { formatRefs } from '../lib/citations'
import { finalDetail, orderFindings } from '../lib/result'
import { CitedText, type CiteContext } from './CitedText'
import { parseBlocks, plainText } from '../lib/markdown'
import { FindingTag, WithPlaceholders } from './ui'

export function AnswerBody({
  result,
  ctx,
  size = 'lg',
}: {
  result: TaskResult
  ctx: CiteContext
  /** "sm" for cards: comparison, list view. */
  size?: 'lg' | 'sm'
}) {
  const gap = size === 'lg' ? 'mb-3.5' : 'mb-2'
  return (
    <div
      className={size === 'lg' ? 'text-body-lg' : 'text-small'}
      lang={result.trace.language}
      dir={result.trace.language === 'ar' ? 'rtl' : 'ltr'}
    >
      {parseBlocks(result.record.answer).map((block, i) =>
        block.type === 'list' ? (
          <ul key={i} className={`${gap} list-disc space-y-1 ps-6 last:mb-0`}>
            {block.items.map((item, j) => (
              <li key={j} className={item.depth ? 'ms-5 list-[circle]' : undefined}>
                <CitedText text={item.text} ctx={ctx} />
              </li>
            ))}
          </ul>
        ) : block.type === 'heading' ? (
          <p key={i} className={`${gap} font-semibold last:mb-0`}>
            <CitedText text={block.text} ctx={ctx} />
          </p>
        ) : (
          <p key={i} className={`${gap} last:mb-0`}>
            {block.lines.map((line, j) => (
              <span key={j}>
                {j > 0 && <br />}
                <CitedText text={line} ctx={ctx} />
              </span>
            ))}
          </p>
        ),
      )}
    </div>
  )
}

function FindingRow({
  finding,
  lang,
  resultLang,
  ctx,
}: {
  finding: Finding
  lang: Lang
  resultLang: Lang
  ctx: CiteContext
}) {
  const t = COPY[lang]
  const refs = formatRefs(finding.citations, resultLang)
  const dir = resultLang === 'ar' ? 'rtl' : 'ltr'
  return (
    <div className="grid grid-cols-1 gap-1.5 border-t border-border py-3.5 sm:grid-cols-[128px_1fr] sm:gap-x-4">
      <div className="pt-0.5">
        <FindingTag status={finding.status} label={t.findings[finding.status]} />
      </div>
      <div className="min-w-0" lang={resultLang} dir={dir}>
        <p
          className={`font-medium ${resultLang === 'ar' ? 'text-[16px] leading-[28px]' : 'text-[15px] leading-[22px]'}`}
        >
          {finding.status === 'satisfied' ? finding.rule : finding.issue} <CitedText text={`(${refs})`} ctx={ctx} />
        </p>
        {finding.clause && (
          <p className="mt-1 text-caption text-fg-muted">
            <bdi>{finding.clause.id}</bdi> · {plainText(finding.clause.title)}
            {finding.clause.page ? (
              <>
                {' · '}
                <bdi lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
                  {t.pageShort} {finding.clause.page}
                </bdi>
              </>
            ) : null}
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
              <bdi lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
                {lang === 'ar' ? `${t.rule}:` : `${t.rule} :`}
              </bdi>{' '}
              {finding.rule}
            </p>
            {finding.fix && (
              <div className="mt-2 rounded-xl border border-border bg-bg-elevated/95 px-3.5 py-2.5 shadow-card">
                <p
                  className="mb-1 text-caption font-medium text-fg-muted"
                  lang={lang}
                  dir={lang === 'ar' ? 'rtl' : 'ltr'}
                >
                  {t.proposedText}
                </p>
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
  const resultLang = result.trace.language
  const findings = orderFindings(finalDetail<{ findings: Finding[] }>(result)?.findings ?? [])
  const issues = findings.filter((f) => f.status !== 'satisfied')
  const met = findings.filter((f) => f.status === 'satisfied')
  return (
    <div>
      <p className="mb-3 text-body-lg">
        {t.issuesSummary(issues.length)} · {t.satisfiedCount(met.length)}
      </p>
      {issues.map((f) => (
        <FindingRow key={f.requirement} finding={f} lang={lang} resultLang={resultLang} ctx={ctx} />
      ))}
      {met.length > 0 && (
        <details className="border-t border-border pt-3">
          <summary className="cursor-pointer text-small text-fg-muted">{t.satisfiedCount(met.length)}</summary>
          {met.map((f) => (
            <FindingRow key={f.requirement} finding={f} lang={lang} resultLang={resultLang} ctx={ctx} />
          ))}
        </details>
      )}
    </div>
  )
}
