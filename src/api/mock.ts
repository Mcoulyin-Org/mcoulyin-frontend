// Mock API for the UI shell: the same shapes and event order as the real one, with delays.
// Every legal text here is the back-end's fictional test gazette (Loi n° 25-9001, Décret
// exécutif n° 25-9002), exported from tests/fixtures/legal/passages.jsonl. No real law, no
// real people.
//
// Which mock answers: a question in Arabic script → the Arabic answer; a question containing
// "1990" → a refusal (out of the collection's window); any other question → the French answer.

import passagesJson from './mock-passages.json'
import type {
  AnswerRecord,
  DraftResult,
  Finding,
  Language,
  Passage,
  PassageView,
  StepKind,
  TaskInput,
  TaskKind,
  TaskResult,
  Trace,
  TraceStep,
} from './types'
import { ApiError } from './errors'
import { detectLang } from '../lib/lang'

const PASSAGES = passagesJson as unknown as Record<string, Passage>
const STEP_MS = 650

type StepSpec = { kind: StepKind; title: string; detail?: Record<string, unknown>; passages?: string[] }

interface Script {
  language: Language
  outcome: Trace['outcome']
  steps: StepSpec[]
  record: Omit<AnswerRecord, 'id'>
}

const QA_FR: Script = {
  language: 'fr',
  outcome: 'answered',
  steps: [
    {
      kind: 'plan',
      title: 'Rewrite the question for search',
      detail: { query: 'durée maximale contrat de travail à durée déterminée', translations: { ar: 'المدة القصوى لعقد العمل محدد المدة' }, error: null },
    },
    {
      kind: 'search',
      title: 'Search round 1: durée maximale contrat de travail à durée déterminée',
      detail: { query: 'durée maximale CDD', arms: [{ text: 'durée maximale CDD', language: 'fr' }], filter: [], pinned: [], hits: [{ id: 'f2025090.dex-25-9002.art3.0', score: 0.91 }, { id: 'f2025090.loi-25-9001.art5.0', score: 0.88 }] },
      passages: ['f2025090.dex-25-9002.art3.0', 'f2025090.loi-25-9001.art5.0'],
    },
    {
      kind: 'answer',
      title: 'Answer citing 2 article(s)',
      detail: { not_found: false, invalid_labels: 0, citations: [{ text: 'Loi n° 25-9001', article: '5' }, { text: 'Décret exécutif n° 25-9002', article: '3' }], provider: 'mock/model' },
      passages: ['f2025090.loi-25-9001.art5.0', 'f2025090.dex-25-9002.art3.0'],
    },
    {
      kind: 'verify',
      title: 'Verify: all 2 claim(s) supported',
      detail: { checked: 2, dropped: [], error: null, citations: [{ text: 'Loi n° 25-9001', article: '5' }, { text: 'Décret exécutif n° 25-9002', article: '3' }] },
    },
  ],
  record: {
    answer:
      "Un contrat de travail à durée déterminée ne peut pas dépasser trente-six (36) mois, renouvellements compris (Décret exécutif n° 25-9002, art. 3).\n\nLa loi fixait d'abord cette limite à vingt-quatre (24) mois (Loi n° 25-9001, art. 5). Le décret exécutif a modifié cet article et porté la durée maximale à trente-six (36) mois (Décret exécutif n° 25-9002, art. 3).",
    refused: false,
    citations: [
      { text: 'Décret exécutif n° 25-9002', article: '3' },
      { text: 'Loi n° 25-9001', article: '5' },
    ],
    passages: ['f2025090.dex-25-9002.art3.0', 'f2025090.loi-25-9001.art5.0'],
  },
}

const QA_AR: Script = {
  language: 'ar',
  outcome: 'answered',
  steps: [
    { kind: 'plan', title: 'Rewrite the question for search', detail: { query: 'المدة القصوى لفترة التجربة', translations: { fr: "durée maximale de la période d'essai" }, error: null } },
    {
      kind: 'search',
      title: "Search round 1: période d'essai durée maximale",
      detail: { query: 'فترة التجربة', arms: [], filter: [], pinned: [], hits: [{ id: 'a2025090.loi-25-9001.art12bis.0', score: 0.93 }] },
      passages: ['a2025090.loi-25-9001.art12bis.0'],
    },
    { kind: 'answer', title: 'Answer citing 1 article(s)', detail: { not_found: false, citations: [{ text: 'القانون رقم 25-9001', article: '12 bis' }] }, passages: ['a2025090.loi-25-9001.art12bis.0'] },
    { kind: 'verify', title: 'Verify: all 1 claim(s) supported', detail: { checked: 1, dropped: [], error: null } },
  ],
  record: {
    answer:
      'لا يمكن أن تتجاوز فترة التجربة ستة (6) أشهر بالنسبة للإطارات، وثلاثة (3) أشهر بالنسبة للعمال الآخرين (القانون رقم 25-9001، المادة 12 مكرر).',
    refused: false,
    citations: [{ text: 'القانون رقم 25-9001', article: '12 bis' }],
    passages: ['a2025090.loi-25-9001.art12bis.0'],
  },
}

const QA_REFUSED: Script = {
  language: 'fr',
  outcome: 'refused',
  steps: [
    { kind: 'plan', title: 'Rewrite the question for search', detail: { query: 'loi de 1990', error: null } },
    { kind: 'search', title: 'Search round 1: loi de 1990', detail: { hits: [] } },
    { kind: 'answer', title: 'Answer: not found in these passages', detail: { not_found: true, citations: [] } },
  ],
  record: {
    answer:
      "Cette question sort du recueil (Journal officiel, 2020 → 30/11/2026) : aucun passage de la collection ne traite d'un texte de 1990. Vous pouvez demander ce que prévoient les textes publiés depuis 2020 sur le même sujet.",
    refused: true,
    citations: [],
    passages: [],
  },
}

const QA_REFUSED_AR: Script = {
  language: 'ar',
  outcome: 'refused',
  steps: [
    { kind: 'plan', title: 'Rewrite the question for search', detail: { query: 'قانون 1990 العمل', error: null } },
    { kind: 'search', title: 'Search round 1: قانون 1990', detail: { hits: [] } },
    { kind: 'answer', title: 'Answer: not found in these passages', detail: { not_found: true, citations: [] } },
  ],
  record: {
    answer:
      'هذا السؤال خارج نطاق المدونة (الجريدة الرسمية، 2020 ← 30/11/2026): لا يتناول أي مقطع في المدونة نصاً صادراً سنة 1990. يمكنك السؤال عمّا تنص عليه النصوص المنشورة منذ 2020 في الموضوع نفسه.',
    refused: true,
    citations: [],
    passages: [],
  },
}

const FINDINGS: Finding[] = [
  {
    requirement: 1,
    status: 'contradicted',
    rule: 'La durée maximale du contrat à durée déterminée est portée à trente-six (36) mois.',
    issue: 'La durée du contrat excède la limite maximale autorisée de trente-six (36) mois.',
    fix: 'Le présent contrat est conclu pour une durée de [DURÉE ≤ 36 MOIS].',
    clause: { id: 'C3', title: 'Article 2 — Durée', page: null },
    quote: 'Le présent contrat est conclu pour une durée de quarante-huit (48) mois.',
    citations: [{ text: 'Décret exécutif n° 25-9002', article: '3' }],
    passages: ['f2025090.dex-25-9002.art3.0', 'a2025090.dex-25-9002.art3.0'],
  },
  {
    requirement: 2,
    status: 'missing',
    rule: "La période d'essai ne peut excéder six (6) mois pour les cadres et trois (3) mois pour les autres travailleurs.",
    issue: "Le contrat ne fixe aucune période d'essai, ni sa durée.",
    fix: "Le salarié est soumis à une période d'essai de [DURÉE ≤ 3 MOIS, 6 MOIS POUR UN CADRE].",
    clause: null,
    quote: '',
    citations: [{ text: 'Loi n° 25-9001', article: '12 bis' }],
    passages: ['f2025090.loi-25-9001.art12bis.0', 'a2025090.loi-25-9001.art12bis.0'],
  },
  {
    requirement: 3,
    status: 'satisfied',
    rule: 'Le licenciement pour faute grave est prononcé après un entretien préalable.',
    issue: '',
    fix: '',
    clause: { id: 'C5', title: 'Article 4 — Rupture', page: null },
    quote: 'Toute rupture pour faute grave est précédée d’un entretien préalable.',
    citations: [{ text: 'Loi n° 25-9001', article: '20' }],
    passages: ['f2025090.loi-25-9001.art20.0', 'f2025090.loi-25-9001.art20.1'],
  },
]

const CHECK: Script = {
  language: 'fr',
  outcome: 'answered',
  steps: [
    { kind: 'read', title: 'Read {file}: 5 clause(s)', detail: { file: '{file}', clauses: [{ id: 'C1', title: 'Préambule', page: null }, { id: 'C2', title: 'Article 1 — Objet', page: null }, { id: 'C3', title: 'Article 2 — Durée', page: null }, { id: 'C4', title: 'Article 3 — Rémunération', page: null }, { id: 'C5', title: 'Article 4 — Rupture', page: null }], cut: false } },
    { kind: 'plan', title: 'Classify: contrat de travail à durée déterminée', detail: { doc_type: 'contrat de travail à durée déterminée', domain: 'travail', queries: ['durée maximale CDD', "période d'essai", 'licenciement faute grave'], error: null } },
    { kind: 'search', title: "Search the rules: durée maximale CDD, période d'essai, licenciement", detail: { hits: [] }, passages: ['f2025090.dex-25-9002.art3.0', 'f2025090.loi-25-9001.art12bis.0', 'f2025090.loi-25-9001.art20.0'] },
    { kind: 'plan', title: 'Checklist: 3 requirement(s)', detail: { requirements: FINDINGS.map((f) => ({ id: f.requirement, text: f.rule, passages: f.passages })), error: null } },
    { kind: 'check', title: 'Check 3 requirement(s): durée, essai, rupture', detail: { not_judged: [], error: null } },
    { kind: 'verify', title: 'Verify: all 3 finding(s) supported', detail: { dropped: [], dropped_requirements: [], error: null } },
    { kind: 'answer', title: 'Report: 2 issue(s), 1 requirement(s) met', detail: { doc_type: 'contrat de travail à durée déterminée', cut: false, findings: FINDINGS } },
  ],
  record: {
    answer: 'Rapport de vérification : 2 écarts, 1 exigence respectée.',
    refused: false,
    citations: [
      { text: 'Décret exécutif n° 25-9002', article: '3' },
      { text: 'Loi n° 25-9001', article: '12 bis' },
      { text: 'Loi n° 25-9001', article: '20' },
    ],
    passages: ['f2025090.dex-25-9002.art3.0', 'f2025090.loi-25-9001.art12bis.0', 'f2025090.loi-25-9001.art20.0', 'f2025090.loi-25-9001.art20.1'],
  },
}

const DRAFT_RESULT: DraftResult = {
  doc_type: 'contrat de travail à durée déterminée',
  document: [
    '# Contrat de travail à durée déterminée',
    '',
    'Entre [NOM DE L’EMPLOYEUR], ci-après « l’employeur », et [NOM DU SALARIÉ], ci-après « le salarié ».',
    '',
    '## Article 1 — Objet',
    '',
    'Le présent contrat fixe les conditions dans lesquelles le salarié est engagé en qualité de [POSTE].',
    '',
    '## Article 2 — Durée',
    '',
    'Le présent contrat est conclu pour une durée de [DURÉE ≤ 36 MOIS], renouvellements compris (Décret exécutif n° 25-9002, art. 3).',
    '',
    '## Article 3 — Période d’essai',
    '',
    'Le salarié est soumis à une période d’essai de [DURÉE ≤ 3 MOIS] (Loi n° 25-9001, art. 12 bis).',
    '',
    '## Article 4 — Rupture',
    '',
    'Le licenciement pour faute grave est prononcé après un entretien préalable, auquel le salarié est convoqué par écrit au moins huit (8) jours à l’avance (Loi n° 25-9001, art. 20).',
  ].join('\n'),
  notes: [
    'Le brief demandait une durée de quatre ans ; la durée maximale est de trente-six (36) mois, le projet laisse donc la durée à compléter dans cette limite (Décret exécutif n° 25-9002, art. 3).',
  ],
  missing: ['Le poste occupé par le salarié.', 'La date de début du contrat.'],
  placeholders: ['[NOM DE L’EMPLOYEUR]', '[NOM DU SALARIÉ]', '[POSTE]', '[DURÉE ≤ 36 MOIS]', '[DURÉE ≤ 3 MOIS]'],
  citations: [
    { text: 'Décret exécutif n° 25-9002', article: '3' },
    { text: 'Loi n° 25-9001', article: '12 bis' },
    { text: 'Loi n° 25-9001', article: '20' },
  ],
}

const DRAFT: Script = {
  language: 'fr',
  outcome: 'answered',
  steps: [
    { kind: 'plan', title: 'Plan: contrat de travail à durée déterminée', detail: { doc_type: DRAFT_RESULT.doc_type, parties: ['employeur', 'salarié'], facts: ['durée demandée : 4 ans'], missing: DRAFT_RESULT.missing, queries: ['durée maximale CDD', "période d'essai"], error: null } },
    { kind: 'search', title: "Search the rules: durée maximale CDD, période d'essai", detail: { hits: [] }, passages: ['f2025090.dex-25-9002.art3.0', 'f2025090.loi-25-9001.art12bis.0'] },
    { kind: 'plan', title: 'Checklist: 3 requirement(s)', detail: { requirements: FINDINGS.map((f) => ({ id: f.requirement, text: f.rule, passages: f.passages })), error: null } },
    { kind: 'draft', title: 'Draft: 1180 chars, 3 passage(s) cited', detail: { chars: 1180, labels: ['S1', 'S2', 'S3'], error: null } },
    { kind: 'check', title: 'Check 3 requirement(s): self-check', detail: { findings: [], error: null } },
    { kind: 'verify', title: 'Verify: all 4 sourced sentence(s) supported', detail: { checked: 4, dropped: [], error: null } },
    { kind: 'answer', title: 'Draft ready: contrat de travail à durée déterminée', detail: { ...DRAFT_RESULT } },
  ],
  record: {
    answer: DRAFT_RESULT.document,
    refused: false,
    citations: DRAFT_RESULT.citations,
    passages: ['f2025090.dex-25-9002.art3.0', 'f2025090.loi-25-9001.art12bis.0', 'f2025090.loi-25-9001.art20.0', 'f2025090.loi-25-9001.art20.1'],
  },
}

const FINDINGS_AR: Finding[] = [
  {
    requirement: 1,
    status: 'contradicted',
    rule: 'ترفع المدة القصوى لعقد العمل محدد المدة إلى ستة وثلاثين (36) شهراً.',
    issue: 'مدة العقد تتجاوز الحد الأقصى المسموح به وهو ستة وثلاثون (36) شهراً.',
    fix: 'أُبرم هذا العقد لمدة [المدة ≤ 36 شهراً].',
    clause: { id: 'C3', title: 'المادة 2 — المدة', page: null },
    quote: 'أُبرم هذا العقد لمدة ثمانية وأربعين (48) شهراً.',
    citations: [{ text: 'المرسوم التنفيذي رقم 25-9002', article: '3' }],
    passages: ['a2025090.dex-25-9002.art3.0', 'f2025090.dex-25-9002.art3.0'],
  },
  {
    requirement: 2,
    status: 'missing',
    rule: 'لا يمكن أن تتجاوز فترة التجربة ستة (6) أشهر بالنسبة للإطارات وثلاثة (3) أشهر بالنسبة للعمال الآخرين.',
    issue: 'لا يحدد العقد أي فترة تجربة ولا مدتها.',
    fix: 'يخضع العامل لفترة تجربة مدتها [المدة ≤ 3 أشهر، أو 6 أشهر للإطار].',
    clause: null,
    quote: '',
    citations: [{ text: 'القانون رقم 25-9001', article: '12 bis' }],
    passages: ['a2025090.loi-25-9001.art12bis.0', 'f2025090.loi-25-9001.art12bis.0'],
  },
  {
    requirement: 3,
    status: 'satisfied',
    rule: 'يقرر التسريح بسبب خطأ جسيم بعد مقابلة مسبقة يستدعى إليها العامل كتابياً.',
    issue: '',
    fix: '',
    clause: { id: 'C5', title: 'المادة 4 — إنهاء العقد', page: null },
    quote: 'يُسبق كل تسريح بسبب خطأ جسيم بمقابلة مسبقة.',
    citations: [{ text: 'القانون رقم 25-9001', article: '20' }],
    passages: ['a2025090.loi-25-9001.art20.0', 'a2025090.loi-25-9001.art20.1'],
  },
]

const CHECK_AR: Script = {
  language: 'ar',
  outcome: 'answered',
  steps: [
    { kind: 'read', title: 'Read {file}: 5 clause(s)', detail: { file: '{file}', clauses: [{ id: 'C1', title: 'الديباجة', page: null }, { id: 'C2', title: 'المادة 1 — الموضوع', page: null }, { id: 'C3', title: 'المادة 2 — المدة', page: null }, { id: 'C4', title: 'المادة 3 — الأجر', page: null }, { id: 'C5', title: 'المادة 4 — إنهاء العقد', page: null }], cut: false } },
    { kind: 'plan', title: 'Classify: عقد عمل محدد المدة', detail: { doc_type: 'عقد عمل محدد المدة', domain: 'العمل', queries: ['المدة القصوى لعقد العمل محدد المدة', 'فترة التجربة', 'التسريح بسبب خطأ جسيم'], error: null } },
    { kind: 'search', title: 'Search the rules: المدة القصوى، فترة التجربة، التسريح', detail: { hits: [] }, passages: ['a2025090.dex-25-9002.art3.0', 'a2025090.loi-25-9001.art12bis.0', 'a2025090.loi-25-9001.art20.0'] },
    { kind: 'plan', title: 'Checklist: 3 requirement(s)', detail: { requirements: FINDINGS_AR.map((f) => ({ id: f.requirement, text: f.rule, passages: f.passages })), error: null } },
    { kind: 'check', title: 'Check 3 requirement(s): المدة، التجربة، التسريح', detail: { not_judged: [], error: null } },
    { kind: 'verify', title: 'Verify: all 3 finding(s) supported', detail: { dropped: [], dropped_requirements: [], error: null } },
    { kind: 'answer', title: 'Report: 2 issue(s), 1 requirement(s) met', detail: { doc_type: 'عقد عمل محدد المدة', cut: false, findings: FINDINGS_AR } },
  ],
  record: {
    answer: 'تقرير التحقق: مخالفتان وشرط واحد مستوفى.',
    refused: false,
    citations: [
      { text: 'المرسوم التنفيذي رقم 25-9002', article: '3' },
      { text: 'القانون رقم 25-9001', article: '12 bis' },
      { text: 'القانون رقم 25-9001', article: '20' },
    ],
    passages: ['a2025090.dex-25-9002.art3.0', 'a2025090.loi-25-9001.art12bis.0', 'a2025090.loi-25-9001.art20.0', 'a2025090.loi-25-9001.art20.1'],
  },
}

const DRAFT_RESULT_AR: DraftResult = {
  doc_type: 'عقد عمل محدد المدة',
  document: [
    '# عقد عمل محدد المدة',
    '',
    'بين [اسم المستخدم]، المشار إليه فيما يلي بـ «المستخدم»، و[اسم العامل]، المشار إليه فيما يلي بـ «العامل».',
    '',
    '## المادة 1 — الموضوع',
    '',
    'يحدد هذا العقد الشروط التي يُوظَّف بموجبها العامل بصفة [المنصب] ابتداءً من [تاريخ البدء].',
    '',
    '## المادة 2 — المدة',
    '',
    'أُبرم هذا العقد لمدة [المدة ≤ 36 شهراً]، بما في ذلك التجديدات (المرسوم التنفيذي رقم 25-9002، المادة 3).',
    '',
    '## المادة 3 — فترة التجربة',
    '',
    'يخضع العامل لفترة تجربة مدتها [المدة ≤ 3 أشهر] (القانون رقم 25-9001، المادة 12 مكرر).',
    '',
    '## المادة 4 — إنهاء العقد',
    '',
    'يقرر التسريح بسبب خطأ جسيم بعد مقابلة مسبقة يُستدعى إليها العامل كتابياً قبل ثمانية (8) أيام على الأقل (القانون رقم 25-9001، المادة 20).',
  ].join('\n'),
  notes: [
    'طلب الموجز مدة أربع سنوات؛ وبما أن المدة القصوى هي ستة وثلاثون (36) شهراً، ترك المشروع حقل المدة للاستكمال ضمن هذا الحد (المرسوم التنفيذي رقم 25-9002، المادة 3).',
  ],
  missing: ['المنصب الذي سيشغله العامل.', 'تاريخ بدء سريان العقد.'],
  placeholders: ['[اسم المستخدم]', '[اسم العامل]', '[المنصب]', '[تاريخ البدء]', '[المدة ≤ 36 شهراً]', '[المدة ≤ 3 أشهر]'],
  citations: [
    { text: 'المرسوم التنفيذي رقم 25-9002', article: '3' },
    { text: 'القانون رقم 25-9001', article: '12 bis' },
    { text: 'القانون رقم 25-9001', article: '20' },
  ],
}

const DRAFT_AR: Script = {
  language: 'ar',
  outcome: 'answered',
  steps: [
    { kind: 'plan', title: 'Plan: عقد عمل محدد المدة', detail: { doc_type: DRAFT_RESULT_AR.doc_type, parties: ['المستخدم', 'العامل'], facts: ['المدة المطلوبة: 4 سنوات'], missing: DRAFT_RESULT_AR.missing, queries: ['المدة القصوى لعقد العمل محدد المدة', 'فترة التجربة'], error: null } },
    { kind: 'search', title: 'Search the rules: المدة القصوى، فترة التجربة', detail: { hits: [] }, passages: ['a2025090.dex-25-9002.art3.0', 'a2025090.loi-25-9001.art12bis.0'] },
    { kind: 'plan', title: 'Checklist: 3 requirement(s)', detail: { requirements: FINDINGS_AR.map((f) => ({ id: f.requirement, text: f.rule, passages: f.passages })), error: null } },
    { kind: 'draft', title: 'Draft: 680 chars, 3 passage(s) cited', detail: { chars: 680, labels: ['S1', 'S2', 'S3'], error: null } },
    { kind: 'check', title: 'Check 3 requirement(s): self-check', detail: { findings: [], error: null } },
    { kind: 'verify', title: 'Verify: all 4 sourced sentence(s) supported', detail: { checked: 4, dropped: [], error: null } },
    { kind: 'answer', title: 'Draft ready: عقد عمل محدد المدة', detail: { ...DRAFT_RESULT_AR } },
  ],
  record: {
    answer: DRAFT_RESULT_AR.document,
    refused: false,
    citations: DRAFT_RESULT_AR.citations,
    passages: ['a2025090.dex-25-9002.art3.0', 'a2025090.loi-25-9001.art12bis.0', 'a2025090.loi-25-9001.art20.0', 'a2025090.loi-25-9001.art20.1'],
  },
}

const uiLanguage = (): Language =>
  typeof document !== 'undefined' && document.documentElement.lang === 'ar' ? 'ar' : 'fr'

/** The typed text decides the answer's language; the interface only covers a blank input. */
function pick(input: TaskInput): Script {
  const typed =
    input.kind === 'question'
      ? input.question
      : input.kind === 'brief'
        ? input.brief
        : (input.instruction ?? '')
  const language =
    detectLang(typed) ??
    (input.kind === 'document' ? detectLang(input.file.name.replace(/\.[^.]+$/, '')) : null) ??
    uiLanguage()
  const ar = language === 'ar'
  if (input.kind === 'document') return ar ? CHECK_AR : CHECK
  if (input.kind === 'brief') return ar ? DRAFT_AR : DRAFT
  if (input.question.includes('1990')) return ar ? QA_REFUSED_AR : QA_REFUSED
  return ar ? QA_AR : QA_FR
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms)
    signal?.addEventListener('abort', () => {
      clearTimeout(timer)
      reject(new DOMException('Aborted', 'AbortError'))
    })
  })
}

export async function mockRunTask(
  input: TaskInput,
  onStep: (step: TraceStep) => void,
  signal?: AbortSignal,
): Promise<TaskResult> {
  const script = pick(input)
  const kind: TaskKind = input.kind
  const id = `ui-mock${Math.random().toString(16).slice(2, 8)}`
  const file = input.kind === 'document' ? input.file.name : ''
  const steps: TraceStep[] = []
  const started = performance.now()
  for (const spec of script.steps) {
    await sleep(STEP_MS, signal)
    const detail = JSON.parse(JSON.stringify(spec.detail ?? {}).replaceAll('{file}', file))
    const step: TraceStep = {
      index: steps.length,
      kind: spec.kind,
      title: spec.title.replace('{file}', file),
      detail,
      passages: spec.passages ?? [],
      llm_calls: ['plan', 'answer', 'verify', 'check', 'draft'].includes(spec.kind) ? 1 : 0,
      duration_ms: STEP_MS,
    }
    steps.push(step)
    onStep(step)
  }
  const trace: Trace = {
    task_id: id,
    task_kind: kind,
    language: script.language,
    model: 'mock/model',
    steps,
    outcome: script.outcome,
    llm_calls: steps.reduce((n, s) => n + s.llm_calls, 0),
    prompt_tokens: 0,
    completion_tokens: 0,
    duration_ms: Math.round(performance.now() - started),
  }
  return { record: { id, ...script.record }, trace }
}

export async function mockPassage(id: string): Promise<PassageView> {
  await sleep(150)
  const passage = PASSAGES[id]
  if (!passage) throw new ApiError(404, 'Passage not found.')
  const prefix = id.slice(0, id.lastIndexOf('.') + 1)
  const article = Object.values(PASSAGES)
    .filter((p) => p.passage_id.startsWith(prefix))
    .sort((a, b) => a.part - b.part)
  const twin = passage.twin_id ? (PASSAGES[passage.twin_id] ?? null) : null
  return { passage, article, twin }
}
