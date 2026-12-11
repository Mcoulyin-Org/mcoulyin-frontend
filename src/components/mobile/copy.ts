// Mobile-only copy kept under src/components/mobile/ to avoid merge conflicts in src/i18n.ts.

import type { Lang } from '../../i18n'

function arPlural(n: number, one: string, two: string, few: string, many: string): string {
  if (n === 1) return one
  if (n === 2) return two
  if (n >= 3 && n <= 10) return `${n} ${few}`
  return `${n} ${many}`
}

const fr = {
  close: 'Fermer',
  sourceOf: (n: number, total: number) => `Source ${n} sur ${total}`,
  sourcesAndSteps: (sources: number, steps: number) =>
    `${sources} source${sources > 1 ? 's' : ''} · ${steps} étape${steps > 1 ? 's' : ''}`,
  stepLine: (done: number, total: number, label: string) => `Étape ${done} sur ${total} · ${label}`,
  stepsDone: (n: number) => `${n} étape${n > 1 ? 's' : ''} terminée${n > 1 ? 's' : ''}`,
  conversationTab: 'Conversation',
  draftTab: 'Brouillon',
  startCheck: 'Lancer la vérification',
  uploadTap: 'PDF, Word ou texte · 20 Mo max',
  fictionalOnly: 'Utilisez des documents fictifs ou anonymisés.',
}

const ar: typeof fr = {
  close: 'إغلاق',
  sourceOf: (n: number, total: number) => `المصدر ${n} من ${total}`,
  sourcesAndSteps: (sources: number, steps: number) =>
    `${arPlural(sources, 'مصدر واحد', 'مصدران', 'مصادر', 'مصدراً')} · ${arPlural(steps, 'خطوة واحدة', 'خطوتان', 'خطوات', 'خطوة')}`,
  stepLine: (done: number, total: number, label: string) => `الخطوة ${done} من ${total} · ${label}`,
  stepsDone: (n: number) => `اكتملت ${arPlural(n, 'خطوة واحدة', 'خطوتان', 'خطوات', 'خطوة')}`,
  conversationTab: 'المحادثة',
  draftTab: 'المسودة',
  startCheck: 'بدء التحقق',
  uploadTap: 'PDF أو Word أو نص · 20 ميغابايت كحد أقصى',
  fictionalOnly: 'استعمل وثائق وهمية أو مجهولة الهوية فقط.',
}

export const MOBILE_COPY: Record<Lang, typeof fr> = { fr, ar }
