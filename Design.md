# MouhamIA — Design System "Atelier" (v1.1)

> Direction **C1 · Atelier — calm thread, quiet side panel**.
> Source of truth for the front end (React + Tailwind + shadcn/Radix).
> Canvas pages: "C1 Atelier · Brand" (brand panel), "C → C1 / C2" (C1 reference screens), "Atelier · Écrans" (states, Arabic, mobile), "Atelier · Parcours" (flows), "Atelier · Logo" (candidates).
> All legal content in examples is illustrative. Keep `[N]` wherever the law text is unknown.

---

## 1. Product and principles

MouhamIA (محامي + IA) is a French/Arabic workbench over the Algerian Journal Officiel (JO), from 2020-01-01 to 2026-11-30. It has three modes: **Question**, **Vérifier un document** and **Rédiger depuis un brief**. Promise: every claim is one interaction away from its text, article and gazette page. MouhamIA gives information. It does not replace a lawyer.

| Principle | In practice |
|---|---|
| **Calm first** | One primary action per screen. No shadows, no gradients, no decorative illustration. Hairlines and space create the hierarchy. |
| **Proof in one click** | Every claim carries a citation marker. Clicking it opens the source in the side panel: passage, then JO page. |
| **Show the work, quietly** | Agent steps sit in *Progression* in the side panel. Done steps are struck through. Never a full-width stepper. |
| **Two voices** | The interface and the AI's wording use sans. Text as published in the JO, and drafts, use serif / Naskh. |
| **Shape before colour** | Non-compliant = solid badge. Missing clause = dashed outline. Refused = neutral. Never colour alone. |
| **Arabic is designed, not mirrored** | Logical CSS only, Arabic-specific line heights and sizes, isolated mixed-script references. |

---

## 2. Brand

### 2.1 Name
- Latin: **MouhamIA**, one word. "Mouham" in ink and "IA" in Cedar green, in the same weight.
- Arabic lockup: **محامي** + **IA** (Latin). *The final Arabic form is still to be confirmed by the team.*
- In running text, write "MouhamIA" with no colour change.

### 2.2 Mark
- A 32 × 32 square with 8 px radius, filled with Ink `#1A1C1B`, holding the letter **م** in white (Noto Naskh Arabic 600, optically centred).
- Variants: Ink square / white letter (default) · Cedar square / white letter · white square with 1 px border / ink letter (on Ink backgrounds, reversed).
- Minimum size 16 px. Under 20 px, use a 4 px radius.
- Clear space = half the mark's height on every side.
- Don't: rotate it, outline the letter, add a gradient or shadow, put the mark inside text, or add a seal, scale or flag.

### 2.3 Lockups
| Lockup | Use |
|---|---|
| Mark alone | App rail, favicon, avatar of the assistant in the thread (22 px) |
| Mark + "MouhamIA" (gap 10 px, wordmark 20 px) | Login, landing, exports |
| Mark + "محامي IA" | Arabic UI, same rules, mark sits at inline-start |

---

## 3. Colour

### 3.1 Tokens (CSS variables)

```css
:root {
  /* surfaces */
  --bg:            #FFFFFF;  /* conversation, documents */
  --bg-subtle:     #FAFAF8;  /* rail, side panel, composer */
  --bg-muted:      #F1F1EE;  /* user bubble, neutral tags, placeholders */
  --bg-segment:    #EFEFEB;  /* segmented control track */
  --bg-active:     #ECECE8;  /* active rail item */

  /* lines */
  --border:        #E6E6E2;
  --border-strong: #D7D7D2;  /* secondary buttons */

  /* text */
  --fg:            #1A1C1B;  /* 17.1:1 on white */
  --fg-muted:      #6B6F6C;  /* 5.1:1 on white, 4.9:1 on --bg-subtle */
  --fg-icon:       #3D403E;

  /* brand */
  --primary:        #0E5A43; /* Cedar, 8.2:1 on white */
  --primary-hover:  #08402F;
  --primary-tint:   #E7F0EC; /* highlights, placeholders, selected */
  --primary-border: #9CC2B2; /* citation marker border */
  --on-primary:     #FFFFFF;

  /* neutral strong action */
  --ink:           #1A1C1B;  /* "Copier le texte", "Save"-type buttons */
  --on-ink:        #FFFFFF;

  /* findings */
  --danger:        #B42318;  /* non conforme, solid; white text 6.6:1 */
  --missing:       #8A5A12;  /* clause manquante, dashed border */
  --missing-fg:    #6E470D;  /* 8.2:1 on white */

  /* focus */
  --ring:          #0E5A43;
}
```

### 3.2 Rules
- Cedar is the only accent. Use it for **send**, links, the open citation, active selection, done states and highlights. Never for big fills or backgrounds larger than a chip.
- Ink buttons are for the main non-send action on a page (for example "Copier le texte"). Use one per view.
- Red is used for **non conforme** only. It is never used for errors in forms (those use `--fg` + an icon + text), and never for "missing".
- Disabled state: text `--fg-muted` on `--bg-muted`, no opacity tricks.
- Dark theme is out of scope for v1. The tokens are named so one can be added later.

### 3.3 JSON (for tooling)

```json
{
  "color": {
    "bg": "#FFFFFF", "bg-subtle": "#FAFAF8", "bg-muted": "#F1F1EE", "bg-segment": "#EFEFEB", "bg-active": "#ECECE8",
    "border": "#E6E6E2", "border-strong": "#D7D7D2",
    "fg": "#1A1C1B", "fg-muted": "#6B6F6C", "fg-icon": "#3D403E",
    "primary": "#0E5A43", "primary-hover": "#08402F", "primary-tint": "#E7F0EC", "primary-border": "#9CC2B2", "on-primary": "#FFFFFF",
    "ink": "#1A1C1B", "on-ink": "#FFFFFF",
    "danger": "#B42318", "missing": "#8A5A12", "missing-fg": "#6E470D", "ring": "#0E5A43"
  },
  "radius": { "xs": 5, "sm": 6, "md": 10, "lg": 12, "xl": 14, "2xl": 16, "full": 9999 },
  "space": [0, 4, 8, 12, 16, 20, 24, 32, 40, 56, 80],
  "motion": { "fast": 120, "base": 160, "panel": 220, "easing": "cubic-bezier(.2,.7,.2,1)" },
  "font": {
    "sans": "'Instrument Sans', 'IBM Plex Sans Arabic', system-ui, sans-serif",
    "sans-ar": "'IBM Plex Sans Arabic', 'Instrument Sans', system-ui, sans-serif",
    "law": "'Noto Serif', Georgia, serif",
    "law-ar": "'Noto Naskh Arabic', 'Noto Serif', serif",
    "mono": "'IBM Plex Mono', ui-monospace, monospace"
  }
}
```

---

## 4. Typography

### 4.1 Families (Google Fonts)
| Role | Latin | Arabic | Where |
|---|---|---|---|
| UI + AI wording | Instrument Sans 400/500/600 | IBM Plex Sans Arabic 400/500/600 | Everything the interface or the model writes |
| Law as published, drafts | Noto Serif 400/600 | Noto Naskh Arabic 400/600 | Passage quotes, the draft document, text titles in the source panel |
| IDs, data | IBM Plex Mono 400 | — | Passage IDs, file names in metadata, placeholders |

### 4.2 Scale — French / LTR
| Token | Size / line | Weight | Use |
|---|---|---|---|
| `display` | 34 / 40, −0.02em | 500 | Home greeting |
| `title-lg` | 24 / 32, −0.01em | 500 | Style pages, empty states |
| `title` | 15 / 22 | 500 | Page header (task title), panel section titles 14/20 600 |
| `body-lg` | 15.5 / 27 | 400 | Assistant answers |
| `body` | 14.5 / 22 | 400 | Bubbles, rows, forms |
| `small` | 13.5 / 20 | 400–500 | Progress steps, properties, buttons |
| `caption` | 12.5 / 18 | 400 | Meta, disclaimers |
| `marker` | 11 / 18 | 600 | Citation numerals |
| `law-body` | 15 / 26 | 400 | Draft document |
| `law-quote` | 14.5 / 24 | 400 | Passage in the source panel |
| `mono` | 12 / 18 | 400 | IDs |

### 4.3 Scale — Arabic / RTL
Arabic runs **+1 to +2 px larger with taller line height**. Never reuse Latin line heights.

| Token | Size / line |
|---|---|
| `display-ar` | 32 / 52 |
| `body-lg-ar` | 16.5 / 32 |
| `body-ar` | 15.5 / 28 |
| `small-ar` | 14 / 24 |
| `law-quote-ar` | 17 / 32 (Naskh) |
| `law-body-ar` | 17 / 34 (Naskh) |

### 4.4 Numerals and mixed script
- Use Western digits (0–9) in both languages, matching the normalised passage metadata: `19-379`, `art. 5`, `p. 8`.
- Wrap every reference inside the other script in `<bdi>`: `المرسوم التنفيذي رقم <bdi>19-379</bdi>`.
- Passage IDs are always LTR monospace: `<bdi dir="ltr" class="font-mono">f2020001.dex-19-379.art5.0</bdi>`.
- Do not apply letter-spacing to Arabic. Do not use italics in Arabic.

---

## 5. Space, radius, elevation, motion

- **Spacing** uses a 4 px base: 4 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 56 · 80. Gaps inside a component are 8–12. Gaps between sections are 16–24. Page padding is 24–32.
- **Radius**: `xs 5` citation marker · `sm 6` finding tags · `md 10` buttons, inputs, icon buttons, segmented items · `lg 12` document surfaces, cards · `xl 14` user bubble · `2xl 16` composer.
- **Elevation**: none on surfaces. The only shadow is on popovers, menus and the mobile sheet: `0 8px 24px rgb(26 28 27 / .08)`. Separation comes from `--border` 1 px.
- **Motion**: `fast 120ms` hover/press · `base 160ms` fades, highlight · `panel 220ms` side panel and sheet. Easing `cubic-bezier(.2,.7,.2,1)`. Streaming text appears word by word without a cursor blink. Moving to a citation scrolls the passage into view and pulses the highlight once (background `--primary-tint` 160 ms).
- **Reduced motion**: remove slide and pulse and keep instant state changes. A spinner becomes a static "en cours" label.

---

## 6. Iconography
- Use the Lucide set (shadcn default), drawn at **20 px in the rail and 18 px in controls**, stroke **1.6**, round caps and joins, colour `--fg-icon`.
- Mode icons: Question = `message-square`, Vérifier = `file-check`, Rédiger = `pencil`, Historique = `clock`, Nouvelle tâche = `plus`, Réglages = `sliders-horizontal`.
- **Mirror in RTL**: arrows, chevrons, back, send, panel-toggle. **Do not mirror**: document, check, clock, search, plus.
- No emoji, no sparkle or "AI" glyphs. The assistant's avatar is the mark.

---

## 7. Layout

### 7.1 Desktop shell (≥ 1280)
```
┌──64──┬────────────── main (flex) ──────────────┬── side panel 360–400 ──┐
│ rail │ header 56: back · title · meta · Share · panel toggle          │
│      │   thread max-w 700, centred              │ Progression            │
│      │   …                                       │ Source n               │
│      │   composer max-w 760, bottom              │ Propriétés             │
└──────┴──────────────────────────────────────────┴────────────────────────┘
```
- **Rail** 64 px, `--bg-subtle`, border on the inline end. From top: mark · New (bordered) · Question · Vérifier · Rédiger · Historique · … · language · settings. The active item uses `--bg-active` and `aria-current="page"`.
- **Main**: `--bg` white. The thread is centred and capped at 700 px. The composer is pinned at the bottom and capped at 760 px.
- **Side panel**: `--bg-subtle`, border on the inline start, resizable 320–480 (shadcn `Resizable`). It can be collapsed with the header toggle. Sections are collapsible (`Collapsible`).
- **Rédaction** is split: chat column 460 (min 360) + editor (flex). The side panel is hidden and its content (obligations, placeholders) moves into the editor's property rows.

### 7.2 Breakpoints (Tailwind defaults)
| Width | Behaviour |
|---|---|
| `xl` ≥ 1280 | Full shell |
| `lg` 1024–1279 | Side panel becomes a `Sheet` from the inline end at 400 px, opened by a citation or the toggle |
| `md` 768–1023 | Rail stays; Rédaction stacks chat over editor with a two-tab switch |
| `< 768` | Mobile (7.3) |

### 7.3 Mobile (390)
- Header 52: mark · task title · language switch `FR | ع`.
- Thin **2 px progress line** under the header while the agent works, with the current step's name below it in `caption` text. Tapping it opens the Progression sheet.
- **Bottom tab bar** 64 px: Question · Vérifier · Rédiger (icon + label). New task is a `+` in the header.
- Evidence opens as a **full-height bottom sheet** with a drag handle, swipe-down to close, and Passage / Page du JO tabs. The "Ouvrir la page du JO" button stays pinned.
- Composer is pinned above the tab bar. Upload uses the native file picker (`accept=".pdf,.doc,.docx"`).
- Targets are ≥ 44 × 44. Primary actions sit in the lower half for one-handed reach.

---

## 8. Components

> Map to shadcn/ui where noted. All spacing uses logical utilities (`ps-*`, `pe-*`, `ms-*`, `me-*`, `start-*`, `end-*`, `border-s`, `border-e`, `text-start`).

### 8.1 Buttons
| Variant | Style | Use |
|---|---|---|
| `send` | 36 × 36, radius 10, `--primary` bg, white arrow | Composer send only |
| `ink` | h 36, px 16, radius 10, `--ink` bg, white 14/500 | Main page action (Copier le texte) |
| `secondary` | h 36–38, `--bg` + 1 px `--border-strong`, `--fg` | Exporter, Ouvrir la page du JO |
| `ghost` | h 34, transparent, `--fg` | Partager, header actions |
| `icon` | 40 × 40 (rail) / 32–36 (header), radius 10 | Rail and toolbar |

States: hover darkens by one step (`--primary-hover`, ink → `#2A2D2B`, secondary bg → `--bg-subtle`). Focus shows a 2 px `--ring` outline with 2 px offset. Disabled uses `--bg-muted` / `--fg-muted`. Loading keeps the width, swaps the label for "En cours…" plus a 12 px ring spinner, and sets `aria-busy`.

### 8.2 Composer
- Container: `--bg-subtle`, 1 px `--border`, radius 16, padding 12/16. Textarea grows from 1 to 6 lines, 15–16 px.
- Bottom row: attach `+` (icon button) · mode segmented control (home only: Question / Vérifier / Rédiger) · language `FR · ع` · send.
- Focus: the border becomes `--border-strong`. No glow.
- Enter sends, Shift+Enter adds a line. While a run is active, send becomes **Arrêter** (`secondary`).

### 8.3 Thread
- **User bubble**: sits at inline-end, max 520 px, `--bg-muted`, radius 14, padding 12/16, `body`. File attachments appear inside the bubble as a white row (icon + name + "· 2 pages").
- **Assistant header**: 22 px mark + `small` `--fg-muted` status, for example "Réponse fondée sur 2 articles · vérifiée ›". It opens Progression.
- **Answer**: `body-lg`, paragraphs 14 px apart, no bubble. The disclaimer goes in `caption` at the end of the first answer of a task.

### 8.4 Citation marker
- Inline, after the claim and before the punctuation: min 18 × 18, radius 5, 1 px `--primary-border`, `--primary` numeral 11/600.
- **Open / selected**: `--primary` fill, white numeral.
- **Unverified** (verifier failed): dashed `--fg-muted` border, `--fg-muted` numeral, tooltip "Non vérifié". Should never ship in a final answer.
- It is a `<button>` with `aria-label="Source 1 : Décret exécutif n° 19-379, art. 5"`. Clicking it opens the side panel at *Source n*.
- Keyboard: `[` and `]` move to the previous / next source when the panel is focused.

### 8.5 Side panel sections
- **Section header**: 14/600 title + meta on the inline end (13 px muted, for example "3 sur 3 étapes ⌄"). 16 px padding, 1 px divider below.
- **Progression**: a list of steps. Done = ✓ + text in `--fg-muted` with `line-through`. Running = 12 px ring (Cedar, top segment transparent) + `--fg`. Pending = 12 px hollow ring + `--fg-muted`. Fixed step names per mode:
  - Question: Chercher dans le recueil → Rédiger la réponse → Vérifier chaque citation
  - Vérifier: Lire et découper → Identifier le type → Chercher les règles → Comparer clause par clause → Vérifier
  - Rédiger: Comprendre le brief → Chercher les obligations → Rédiger → Se relire
- **Source n**: pager "‹ 1 / 2 ›" · segmented control **Passage | Page du JO** · passage quote (`law-quote` on white, radius 10, border, article label highlighted with `--primary-tint`) · JO thumbnail 64 × 84 + "JO n° 01 · 5 janvier 2020 · page 8" + `secondary` "Ouvrir la page du JO ↗". The *Page du JO* tab shows the real PDF page (pdf.js) at `page_start` with the article box highlighted.
- **Propriétés**: key/value rows (92 px key column, 13 px): Texte · Article · Passage (mono) · Arabe / Français (twin link).

### 8.6 Segmented control (`Tabs`)
Track `--bg-segment`, radius 10, padding 3. Item h 32, radius 8. Selected item: `--bg` with a 1 px `--border` ring and `--fg`. Unselected: `--fg-muted`.

### 8.7 Finding tags and rows (Vérifier)
| State | Tag |
|---|---|
| Non conforme | h 24, radius 6, `--danger` bg, white 12/600 |
| Clause manquante | h 22, radius 6, 1.5 px **dashed** `--missing`, text `--missing-fg` 12/600 |
| Conforme | not listed by default ("5 conformes" summary line) |
| Hors du recueil (refused) | h 24, radius 6, `--bg-muted`, `--fg-muted` |

**Finding row**: grid `128px | 1fr | auto`, 14 px vertical padding, divider above. Columns: tag · title (15/500) + explanation (14) with citation marker · action link ("Correction", "Texte proposé"). Ordered as non conforme first, then missing.

### 8.8 Property rows (Rédiger editor)
Grid `120px | 1fr`, min-h 34. Values are neutral tags (`--bg-muted`, radius 8, h 28, 13 px). The placeholder count tag uses `--primary-tint` / `--primary`.

### 8.9 Placeholder token
Mono 13 px, `--primary` text on `--primary-tint`, radius 4, padding 1/5: `[DATE DE DÉBUT]` / `[تاريخ البدء]`. Clicking it opens an inline popover to fill the value. It is never filled with invented data.

### 8.10 Editor toolbar
h 46, divider below: block type select ("Paragraphe ⌄") · B / I / U · on the inline end, segmented **Brouillon | Obligations**. Uses shadcn `Toggle`, `Select` and `Tabs`.

### 8.11 Starter rows (home)
A 2 × 2 grid with gap 10. Each row: white, 1 px `--border`, radius 12, padding 14/16, a 36 px `--bg-subtle` icon tile with a Cedar icon, title 14.5/500, sub 13 muted, and a chevron on the inline end.

### 8.12 Refused answer
Same layout as an answer. The assistant header reads "Question hors du recueil". The body is one short paragraph saying why (out of the 2020-01-01 → 2026-11-30 window, not Algerian law, or no passage states it) plus one suggestion. No citations, no sources section, Progression shown. Never styled as an error.

### 8.13 Passage-ID lookup
Pasting an ID that matches `^[fa]\d{7}\.[a-z]+-[0-9a-z-]+\.(art\d+[a-z]*|pre|annex\d+|body)\.\d+$` into the composer or the ⌘K `Command` opens the side panel directly at that passage, with no LLM call. An unknown ID shows "Aucun passage avec cet identifiant." with the ID echoed in mono.

### 8.14 Toasts and errors
Use shadcn `Sonner`, at the inline-end bottom, white with 1 px border and the popover shadow. Errors are plain sentences with a retry button. Use red only for findings.

---

## 9. RTL rules
- Set `dir="rtl"` and `lang="ar"` on `<html>` when Arabic is active. Every layout uses logical properties. The rail moves to the right and the side panel to the left automatically.
- The thread mirrors: user bubbles sit at inline-end (left in RTL).
- Directional icons mirror (`rtl:-scale-x-100`).
- Apply Arabic type tokens (4.3), not the Latin sizes.
- Citation markers stay after the claim. In RTL that is visually on the left of the period.
- French passages shown in an Arabic answer keep `dir="ltr"` on their quote block and use the Latin law font.
- Test every screen with a long Arabic text title and a mixed line such as `وفقاً لـ <bdi>Décret exécutif n° 19-379</bdi>، المادة 5`.

---

## 10. Accessibility
- Text contrast ≥ 4.5:1 (all tokens pass; `--fg-muted` is the floor). Focus ring is always visible.
- Controls use real `<button>`, `<a href>`, `<label>`. Icon-only buttons have `aria-label`.
- The side panel is a `complementary` landmark. The mobile sheet is a `dialog` with focus trap and Esc to close.
- Progression has `aria-live="polite"` on the current step. Streaming answers announce once when complete, not per token.
- Findings never rely on colour: tag text + solid/dashed shape.

---

## 11. Tone of voice
Plain, precise and modest. Say what the JO says and where. Say clearly what it does not cover. Never promise an outcome. Write in short sentences in the user's language, and use *vous* in French.

| Context | Français | العربية |
|---|---|---|
| Composer placeholder | Que prévoit le droit algérien sur… | ماذا ينص القانون الجزائري بشأن… |
| Home greeting | Bonsoir. Posez une question, déposez un document ou décrivez ce qu'il faut rédiger. | مساء الخير. اطرح سؤالاً أو أودِع وثيقة أو صِف ما تريد صياغته. |
| Grounded status | Réponse fondée sur 2 articles · vérifiée | إجابة مُسندة إلى مادتين · تم التحقق |
| Partial coverage | Le recueil ne traite pas [N] ; cette partie n'est pas couverte. | لا تتناول المجموعة [N]؛ هذا الجزء غير مشمول. |
| Refused | Cette question sort du recueil (Journal officiel, 2020 → 30/11/2026). | هذا السؤال خارج نطاق المجموعة (الجريدة الرسمية، 2020 ← 30/11/2026). |
| Disclaimer | MouhamIA informe, il ne remplace pas un avocat. | يقدّم MouhamIA معلومات ولا يُغني عن استشارة محامٍ. |
| Open source | Ouvrir la page du JO | فتح صفحة الجريدة الرسمية |
| Copy ID | Copier l'ID | نسخ المعرّف |
| Non-compliant | Non conforme | غير مطابق |
| Missing clause | Clause manquante | بند ناقص |
| Upload | Déposez un PDF ou un fichier Word | أودِع ملف PDF أو Word |
| Step (search) | Chercher dans le recueil | البحث في المجموعة |
| Step (verify) | Vérifier chaque citation | التحقق من كل إحالة |
| Placeholder | [DATE DE DÉBUT] | [تاريخ البدء] |
| Unknown ID | Aucun passage avec cet identifiant. | لا يوجد مقطع بهذا المعرّف. |

> Arabic microcopy is a first draft. Have a native legal reader review it before release.

---

## 12. Implementation notes

### 12.1 Tailwind (excerpt)
```js
// tailwind.config.js
export default {
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)', 'bg-subtle': 'var(--bg-subtle)', 'bg-muted': 'var(--bg-muted)',
        border: 'var(--border)', 'border-strong': 'var(--border-strong)',
        fg: 'var(--fg)', 'fg-muted': 'var(--fg-muted)',
        primary: { DEFAULT: 'var(--primary)', hover: 'var(--primary-hover)', tint: 'var(--primary-tint)', border: 'var(--primary-border)' },
        ink: 'var(--ink)', danger: 'var(--danger)', missing: { DEFAULT: 'var(--missing)', fg: 'var(--missing-fg)' },
      },
      borderRadius: { xs: '5px', sm: '6px', md: '10px', lg: '12px', xl: '14px', '2xl': '16px' },
      fontFamily: {
        sans: ['Instrument Sans', 'IBM Plex Sans Arabic', 'system-ui', 'sans-serif'],
        law: ['Noto Serif', 'Georgia', 'serif'],
        'law-ar': ['Noto Naskh Arabic', 'Noto Serif', 'serif'],
        mono: ['IBM Plex Mono', 'ui-monospace', 'monospace'],
      },
      transitionTimingFunction: { atelier: 'cubic-bezier(.2,.7,.2,1)' },
      transitionDuration: { fast: '120ms', base: '160ms', panel: '220ms' },
    },
  },
};
```
In `:lang(ar)`, swap `--font-sans` to IBM Plex Sans Arabic first and apply the Arabic size tokens.

### 12.2 shadcn mapping
`Sidebar` (rail) · `Resizable` (side panel) · `Sheet` (panel < xl, mobile evidence) · `Collapsible` (panel sections) · `Tabs` (segmented) · `Command` (⌘K + passage-ID lookup) · `Tooltip` (citation preview) · `Popover` (placeholder fill) · `Select`, `Toggle` (editor toolbar) · `Badge` → custom `FindingTag` · `Sonner` (toasts) · `ScrollArea` (thread, panel).

### 12.3 Component names (React)
`AppRail`, `TaskHeader`, `Thread`, `UserBubble`, `AssistantMessage`, `CitationMarker`, `Composer`, `SidePanel`, `ProgressSteps`, `SourceSection`, `PassageQuote`, `GazettePage`, `PropertyList`, `FindingTag`, `FindingRow`, `PlaceholderToken`, `DraftEditor`, `StarterGrid`, `RefusedAnswer`, `MobileTabBar`, `EvidenceSheet`.

### 12.4 Performance
Load fonts with `display=swap`, subset to Latin + Arabic, three families plus mono. No images except the PDF page canvas. Render the gazette page lazily with pdf.js at the passage page only.

---

## 13. Screen inventory (canvas → route)

Each row is an artboard on the design canvas. Build each route to match the artboard pixel for pixel at 1440 / 390, using the tokens above.

| Route | State | Desktop FR | Desktop AR | Mobile FR | Mobile AR |
|---|---|---|---|---|---|
| `/` (home) | empty, composer + starters | `C1-Home` | `S-AR-Home` | `M-FR-Home` | mirror of `M-FR-Home` |
| `/ask/:id` | running | `S-FR-AskRunning` | mirror | `M-FR-AskRunning` | mirror |
| `/ask/:id` | answered + source open | `C1-Ask` | `S-AR-Ask` | `M-FR-Answer` + `M-FR-Evidence` | `M-AR-Answer` + `M-AR-Evidence` |
| `/ask/:id` | refused | `S-FR-Refused` | mirror | same layout as answer, no sources row | mirror |
| ⌘K / composer | passage-ID lookup | `S-FR-Lookup` | mirror | full-screen `Command` | mirror |
| `/check/new` | empty (upload) | `S-FR-CheckEmpty` | mirror | `M-FR-CheckUpload` | mirror |
| `/check/:id` | findings | `C1-Check` | `S-AR-Check` | `M-FR-Findings` | `M-AR-Findings` |
| `/draft/new` | empty (brief) | `S-FR-DraftEmpty` | mirror | Conversation tab of `M-FR-Draft` | mirror |
| `/draft/:id` | drafting / done | `C1-Draft` | `S-AR-Draft` | `M-FR-Draft` | mirror |
| `/history` | empty | `S-FR-HistoryEmpty` | mirror | list under the tab bar's "Question" header menu | mirror |
| — | user flows | `S-Flows` | | | |
| — | brand | `C1-Brand` | | | |

"Mirror" means the same component tree with `dir="rtl"`, Arabic copy (§11) and Arabic type tokens (§4.3). Do not build separate Arabic components.

## 14. Empty, loading and edge states

| State | Rule |
|---|---|
| **Home** | Greeting (`display`), one-line prompt, composer with mode switch, four starter rows, footer with collection range + disclaimer. |
| **Running** | The assistant header shows a spinner and the current step name. Text streams. A citation marker appears only after the verifier confirms it. The composer's send becomes **Arrêter**. The side panel's Sources section shows a dashed empty box: "Pas encore de source". |
| **Refused** | See §8.12. Offer one reformulation as a secondary button. No sources section content. |
| **Partial answer** | Answer the covered part, then add one sentence in `--fg-muted`: "Le recueil ne traite pas [N] ; cette partie n'est pas couverte." |
| **Check, no file** | Dashed drop zone (`--border-strong`, radius 16) with upload icon, a "Que faut-il vérifier ?" field, and the primary button disabled with the reason beside it. |
| **Check, compliant** | The summary line plus "Aucun écart trouvé", the sources list and Progression. No finding rows. |
| **Draft, empty** | Chat column with three example briefs as secondary buttons. Editor shows a dashed placeholder page explaining placeholders. |
| **History, empty** | Clock icon tile, "Aucune tâche pour l'instant", one-line explanation, **Nouvelle tâche** (ink button). |
| **Unknown passage ID** | "Aucun passage avec cet identifiant." with the ID echoed in mono. |
| **Network / model error** | Toast + inline retry under the last message: "La réponse n'a pas pu être générée. Réessayer". Never shown in red. |
| **Upload error** | Under the drop zone, `--fg` text + icon: "Format non pris en charge (PDF ou Word uniquement)" or "Fichier trop lourd (20 Mo max)". |
| **Skeletons** | Not used. Prefer the running state with real step names. |

## 15. User flows

See the `S-Flows` artboard. In summary:

- **A · Question**: composer → Progression (search → write → verify) → decision *a passage establishes it?* → **yes**: answer + citations → citation click → Source panel → JO page · **no**: refused answer.
- **B · Vérifier**: upload + instruction → read and split → search rules and passages → decision *gaps?* → **yes**: findings (non-compliant first, then missing) → correction or proposed text + source · **no**: compliant summary.
- **C · Rédiger**: brief → decision *missing facts?* → **yes**: clarifying questions, then placeholders · then the obligations list → write article by article → self-check by the Vérifier agent → draft + placeholders.
- **D · Ouvrir un passage**: paste an ID (⌘K or composer) → decision *known ID?* → **yes**: Source panel → JO page · **no**: "Aucun passage avec cet identifiant."
- **E · Langue**: FR | ع switch at any time → `dir` flips, Arabic fonts and sizes → the answer follows the question's language → the twin passage is reachable from Propriétés.

## 16. Mobile screen rules (390 × 844)

- **Header** (52): 28 px mark · task title (ellipsis) · FR | ع switch, two 36 × 30 buttons with an ink fill on the active one.
- **Progress line**: right under the header while a run is active and after it ends, so the trace stays one tap away. 2 px track `--border` with fill `--primary`, plus a `caption` line "Étape 2 sur 3 · …". Tapping opens Progression in a sheet.
- **Composer**: one line, 44 px controls, pinned above the tab bar. Send is 44 × 44.
- **Tab bar** (64): Question · Vérifier · Rédiger. Icon 22 + label 12. Active item uses `--primary` and 600 weight.
- **Answer**: citation markers are enlarged to 24 × 24 for touch. Under the answer, a 48 px row "2 sources · 3 étapes ✓ ›" opens the evidence sheet.
- **Evidence sheet**: overlay `rgb(26 28 27 / .24)`, sheet from 56 px below the top with radius 16 on top corners, handle, title "Source 1 sur 2" + close (44 × 44), segmented control (40 px items), passage, meta, JO page preview, and a pinned 48 px ink button "Ouvrir la page du JO". Swipe down or Esc closes it. Focus is trapped while open.
- **Vérifier**: drop zone reads "Choisir un fichier" and opens the native picker. The primary button is full width, 48 px, at the bottom.
- **Rédiger**: a segmented control switches between **Conversation** and **Brouillon**. "Copier le texte" is full width at the bottom.

## 17. Logo — pending

The current mark (§2.2) is a placeholder. Three candidates are on the `S-Logos` artboard: Monogramme, Crochets and Mīm géométrique. When the final logo arrives, update only:
1. §2.2 Mark (shape, variants, minimum size, container or not).
2. §2.3 Lockups if the mark has no container (the rail then uses a 24 px sign on `--bg-subtle`).
3. §3 Colour only if the logo brings a new colour. Prefer keeping Cedar as the single accent.

Components reference the logo through one `<Logo variant="mark|lockup|lockup-ar" size>` component, so the swap is a single file.

## 18. Don'ts
- No drop shadows on cards, no gradients, no glassmorphism, no 3D.
- No pill chips for citations. The pill shape is not used in v1.
- No full-width 5-box stepper. Progress lives in the side panel.
- No red except for non conforme. Colour never carries meaning alone.
- No physical `left` / `right` in CSS.
- No invented legal text, article numbers or personal data in UI copy or fixtures.
