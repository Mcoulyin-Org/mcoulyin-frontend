// The language an answer is written in follows the text the user typed, never the interface
// language (Design.md §14, E · Langue). Same rule as the back-end's agent/language.py: count the
// letters outside quotes, and keep the majority script — so a French question quoting an Arabic
// term stays French.

import type { Language } from '../api/types'

const QUOTED = /«[^»]*»|“[^”]*”|"[^"]*"/g
const ARABIC = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/
const LETTER = /^\p{L}$/u

export function detectLang(text: string): Language | null {
  const unquoted = [...text.replace(QUOTED, ' ')].filter((ch) => LETTER.test(ch))
  // Only a quote: count it anyway, as the back-end does.
  const letters = unquoted.length ? unquoted : [...text].filter((ch) => LETTER.test(ch))
  if (!letters.length) return null
  const arabic = letters.filter((ch) => ARABIC.test(ch)).length
  return arabic > letters.length - arabic ? 'ar' : 'fr'
}
