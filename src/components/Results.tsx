// What the assistant shows once a task is done: an answer, a findings report or a draft.

import { Copy } from 'lucide-react'
import { useState } from 'react'
import type { DraftResult, Finding, TaskResult } from '../api/types'
import { COPY, type Lang } from '../i18n'
import { formatRefs } from '../lib/citations'
import { finalDetail } from '../lib/result'
import { CitedMarkdown, CitedText, type CiteContext } from './CitedText'
import { FindingTag, WithPlaceholders } from './ui'

export function AnswerBody({ result, ctx }: { result: TaskResult; ctx: CiteContext }) {
  const paragraphs = result.record.answer.split(/\n{2,}/).filter((p) => p.trim())
  return (
    <div className="text-body-lg" lang={result.trace.language} dir={result.trace.language === 'ar' ? 'rtl' : 'ltr'}>
      {paragraphs.map((p, i) => (
        <p key={i} className="mb-3.5 last:mb-0">
          <CitedText text={p} ctx={ctx} />
        </p>
      ))}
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
    <div className="finding-row grid grid-cols-[128px_1fr] gap-x-4 border-t border-border py-3.5">
      <div className="pt-0.5">
        <FindingTag status={finding.status} label={t.findings[finding.status]} />
      </div>
      <div className="min-w-0" lang={resultLang} dir={dir}>
        <p className="text-[15px] leading-[22px] font-medium">
          {finding.status === 'satisfied' ? finding.rule : finding.issue}{' '}
          <CitedText text={`(${refs})`} ctx={ctx} />
        </p>
        {finding.clause && (
          <p className="mt-1 text-caption text-fg-muted">
            <bdi>{finding.clause.id}</bdi> · {finding.clause.title}
            {finding.clause.page ? ` · ${t.pageShort} ${finding.clause.page}` : ''}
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
              {lang === 'ar' ? `${t.rule}:` : `${t.rule} :`} {finding.rule}
            </p>
            {finding.fix && (
              <div className="mt-2 rounded-lg border border-border bg-bg-subtle px-3 py-2">
                <p className="mb-1 text-caption font-medium text-fg-muted" lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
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

export function DraftBody({ result, lang, ctx }: { result: TaskResult; lang: Lang; ctx: CiteContext }) {
  const t = COPY[lang]
  const [copied, setCopied] = useState(false)
  const draft = finalDetail<DraftResult>(result)
  const document = draft?.document ?? result.record.answer
  const language = result.trace.language
  const copy = async () => {
    await navigator.clipboard.writeText(document)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }
  return (
    <div>
      <article
        lang={language}
        dir={language === 'ar' ? 'rtl' : 'ltr'}
        className="law-body rounded-lg border border-border bg-bg px-8 py-7"
      >
        <CitedMarkdown text={document} ctx={ctx} />
      </article>
      <div className="mt-3 flex justify-end">
        <button
          type="button"
          onClick={copy}
          className="flex h-9 items-center gap-2 rounded-md bg-ink px-4 text-[14px] font-medium text-white hover:bg-ink-hover"
        >
          <Copy size={16} strokeWidth={1.6} />
          {copied ? t.copied : t.copyText}
        </button>
      </div>
      {draft && draft.notes.length > 0 && (
        <section className="mt-6">
          <h3 className="mb-2 text-[14px] font-semibold">{t.notes}</h3>
          <ul
            lang={language}
            dir={language === 'ar' ? 'rtl' : 'ltr'}
            className="list-disc space-y-1.5 ps-5 text-body"
          >
            {draft.notes.map((note, i) => (
              <li key={i}>
                <CitedText text={note} ctx={ctx} />
              </li>
            ))}
          </ul>
        </section>
      )}
      {draft && draft.missing.length > 0 && (
        <section className="mt-5">
          <h3 className="mb-2 text-[14px] font-semibold">{t.missingFacts}</h3>
          <ul
            lang={language}
            dir={language === 'ar' ? 'rtl' : 'ltr'}
            className="list-disc space-y-1 ps-5 text-body"
          >
            {draft.missing.map((fact, i) => (
              <li key={i}>{fact}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
