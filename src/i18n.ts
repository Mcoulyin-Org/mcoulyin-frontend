// Interface copy in French and Arabic (Design.md §11). The Arabic is a first draft: have a native
// legal reader review it before the demo. The product name comes from APP_NAME only.

import { APP_NAME } from './config'

export type Lang = 'fr' | 'ar'
export type Mode = 'question' | 'document' | 'brief'

const fr = {
  modes: { question: 'Question', document: 'Vérifier', brief: 'Rédiger' } as Record<Mode, string>,
  modeTitles: {
    question: 'Question',
    document: 'Vérifier un document',
    brief: 'Rédiger depuis un brief',
  } as Record<Mode, string>,
  greeting: 'Bonsoir. Posez une question, déposez un document ou décrivez ce qu’il faut rédiger.',
  placeholder: {
    question: 'Que prévoit le droit algérien sur…',
    document: 'Que faut-il vérifier ? (facultatif)',
    brief: 'Décrivez le document à rédiger : type, parties, durée, conditions…',
  } as Record<Mode, string>,
  send: 'Envoyer',
  stop: 'Arrêter',
  newTask: 'Nouvelle tâche',
  upload: 'Déposez un PDF ou un fichier Word',
  chooseFile: 'Choisir un fichier',
  fileRequired: 'Ajoutez d’abord un document.',
  tooLarge: 'Fichier trop lourd (20 Mo max)',
  badFormat: 'Format non pris en charge (PDF, Word ou texte uniquement)',
  disclaimer: `${APP_NAME} informe, il ne remplace pas un avocat.`,
  collection: 'Journal officiel de la République algérienne, du 1er janvier 2020 au 30 novembre 2026.',
  running: 'En cours…',
  grounded: (n: number) => `Réponse fondée sur ${n} article${n > 1 ? 's' : ''} · vérifiée`,
  refusedHeader: 'Question hors du recueil',
  fallbackHeader: 'Service indisponible',
  progress: 'Progression',
  stepsMeta: (done: number, total: number) => `${done} sur ${total} étapes`,
  source: 'Source',
  noSourceYet: 'Pas encore de source',
  properties: 'Propriétés',
  passageTab: 'Passage',
  pageTab: 'Page du JO',
  openGazette: 'Ouvrir la page du JO',
  officialSite: 'joradp.dz',
  text: 'Texte',
  article: 'Article',
  passage: 'Passage',
  twinLabel: { fr: 'Français', ar: 'Arabe' } as Record<Lang, string>,
  copyId: 'Copier l’ID',
  copied: 'Copié',
  unknownId: 'Aucun passage avec cet identifiant.',
  idLookup: 'Ouvrir un passage par son identifiant',
  joIssue: (n: number, date: string, page: number) => `JO n° ${n} · ${date} · page ${page}`,
  findings: {
    contradicted: 'Non conforme',
    missing: 'Clause manquante',
    satisfied: 'Conforme',
  },
  satisfiedCount: (n: number) => `${n} exigence${n > 1 ? 's' : ''} respectée${n > 1 ? 's' : ''}`,
  issuesSummary: (n: number) => (n ? `${n} écart${n > 1 ? 's' : ''} trouvé${n > 1 ? 's' : ''}` : 'Aucun écart trouvé'),
  proposedText: 'Texte proposé',
  clauseQuote: 'Clause du document',
  rule: 'Règle',
  notes: 'Points d’attention',
  missingFacts: 'Informations à compléter',
  placeholders: 'Champs à remplir',
  copyText: 'Copier le texte',
  error: 'La réponse n’a pas pu être générée.',
  retry: 'Réessayer',
  closePanel: 'Fermer le panneau',
  openPanel: 'Ouvrir le panneau',
  starters: {
    question: [
      'Quelle est la durée maximale d’un CDD ?',
      'Que prévoyait une loi de 1990 sur le travail ?',
    ],
    brief: [
      'Un CDD de quatre ans entre une entreprise et un technicien, avec une période d’essai.',
    ],
  },
  stepNames: {
    plan: 'Préparer',
    search: 'Chercher dans le recueil',
    read: 'Lire et découper',
    check: 'Comparer clause par clause',
    draft: 'Rédiger',
    verify: 'Vérifier chaque citation',
    answer: 'Réponse',
    error: 'Erreur',
  } as Record<string, string>,
  removeFile: 'Retirer le fichier',
  fileSize: (kb: number) => `${kb} Ko`,
  pageShort: 'p.',
  prevSource: 'Source précédente',
  nextSource: 'Source suivante',
  idPlaceholder: 'f2025090.loi-25-9001.art5.0',
}

type Copy = typeof fr

function arPlural(n: number, one: string, two: string, few: string, many: string): string {
  if (n === 1) return one
  if (n === 2) return two
  if (n >= 3 && n <= 10) return `${n} ${few}`
  return `${n} ${many}`
}

const ar: Copy = {
  modes: { question: 'سؤال', document: 'تحقق', brief: 'صياغة' },
  modeTitles: { question: 'سؤال', document: 'التحقق من وثيقة', brief: 'الصياغة انطلاقاً من موجز' },
  greeting: 'مساء الخير. اطرح سؤالاً أو أودِع وثيقة أو صِف ما تريد صياغته.',
  placeholder: {
    question: 'ماذا ينص القانون الجزائري بشأن…',
    document: 'ما الذي يجب التحقق منه؟ (اختياري)',
    brief: 'صِف الوثيقة المطلوبة: النوع، الأطراف، المدة، الشروط…',
  },
  send: 'إرسال',
  stop: 'إيقاف',
  newTask: 'مهمة جديدة',
  upload: 'أودِع ملف PDF أو Word',
  chooseFile: 'اختيار ملف',
  fileRequired: 'أضف وثيقة أولاً.',
  tooLarge: 'الملف كبير جداً (20 ميغابايت كحد أقصى)',
  badFormat: 'صيغة غير مدعومة (PDF أو Word أو نص فقط)',
  disclaimer: `يقدّم ${APP_NAME} معلومات ولا يُغني عن استشارة محامٍ.`,
  collection: 'الجريدة الرسمية للجمهورية الجزائرية، من 1 يناير 2020 إلى 30 نوفمبر 2026.',
  running: 'جارٍ…',
  grounded: (n: number) => `إجابة مُسندة إلى ${arPlural(n, 'مادة واحدة', 'مادتين', 'مواد', 'مادة')} · تم التحقق`,
  refusedHeader: 'سؤال خارج نطاق المجموعة',
  fallbackHeader: 'الخدمة غير متاحة',
  progress: 'سير العمل',
  stepsMeta: (done: number, total: number) => `${done} من ${arPlural(total, 'خطوة واحدة', 'خطوتين', 'خطوات', 'خطوة')}`,
  source: 'المصدر',
  noSourceYet: 'لا يوجد مصدر بعد',
  properties: 'الخصائص',
  passageTab: 'المقطع',
  pageTab: 'صفحة الجريدة',
  openGazette: 'فتح صفحة الجريدة الرسمية',
  officialSite: 'joradp.dz',
  text: 'النص',
  article: 'المادة',
  passage: 'المقطع',
  twinLabel: { fr: 'الفرنسية', ar: 'العربية' },
  copyId: 'نسخ المعرّف',
  copied: 'تم النسخ',
  unknownId: 'لا يوجد مقطع بهذا المعرّف.',
  idLookup: 'فتح مقطع بمعرّفه',
  joIssue: (n: number, date: string, page: number) => `الجريدة الرسمية عدد ${n} · ${date} · صفحة ${page}`,
  findings: { contradicted: 'غير مطابق', missing: 'بند ناقص', satisfied: 'مطابق' },
  satisfiedCount: (n: number) =>
    n === 0 ? 'لا توجد شروط مستوفاة' : arPlural(n, 'شرط واحد مستوفى', 'شرطان مستوفيان', 'شروط مستوفاة', 'شرطاً مستوفى'),
  issuesSummary: (n: number) =>
    n === 0 ? 'لم يُعثر على أي خلل' : arPlural(n, 'خلل واحد', 'خللان', 'اختلالات', 'خللاً'),
  proposedText: 'النص المقترح',
  clauseQuote: 'بند الوثيقة',
  rule: 'القاعدة',
  notes: 'تنبيهات',
  missingFacts: 'معلومات يجب استكمالها',
  placeholders: 'حقول يجب ملؤها',
  copyText: 'نسخ النص',
  error: 'تعذّر إنشاء الإجابة.',
  retry: 'إعادة المحاولة',
  closePanel: 'إغلاق اللوحة',
  openPanel: 'فتح اللوحة',
  starters: {
    question: ['ما هي المدة القصوى لفترة التجربة؟', 'ماذا كان ينص قانون من سنة 1990 بشأن العمل؟'],
    brief: ['عقد عمل محدد المدة لأربع سنوات بين مؤسسة وتقني، مع فترة تجربة.'],
  },
  stepNames: {
    plan: 'التحضير',
    search: 'البحث في المجموعة',
    read: 'القراءة والتقطيع',
    check: 'المقارنة بنداً بنداً',
    draft: 'الصياغة',
    verify: 'التحقق من كل إحالة',
    answer: 'الإجابة',
    error: 'خطأ',
  },
  removeFile: 'إزالة الملف',
  fileSize: (kb: number) => `${kb} ك.ب`,
  pageShort: 'ص.',
  prevSource: 'المصدر السابق',
  nextSource: 'المصدر التالي',
  idPlaceholder: 'a2025090.loi-25-9001.art12bis.0',
}

export const COPY: Record<Lang, Copy> = { fr, ar }

/** A date as the gazette prints it: "16 novembre 2025" / "16 نوفمبر 2025". */
export function formatDate(iso: string, lang: Lang): string {
  const date = new Date(`${iso}T00:00:00`)
  return date.toLocaleDateString(lang === 'ar' ? 'ar-DZ-u-nu-latn' : 'fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}
