# Legal Workbench: web UI

The web interface of the Algerian Legal Workbench (DevFest Algiers 2026): ask a question, check a
document or draft one from a brief, in French or Arabic, and open the gazette passage behind every
citation in one click. The back-end, the agents and the run command live in
[qanun-backend](https://github.com/Mcoulyin-Org/qanun-backend); this repo only shows what its API
returns. It follows the "Atelier" design system (`Design.md`, kept by P4).

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
```

It starts in **mock mode**: answers come from `src/api/mock.ts`, streamed step by step like the
real API, so no back-end is needed. The mock uses the back-end's fictional test gazette
(Loi n° 25-9001, Décret exécutif n° 25-9002), not real law. In mock mode a question containing
"1990" shows a refusal, and a question in Arabic script gets the Arabic answer.

To use the real back-end (`make dev` in qanun-backend, on port 8000), create `.env.local`:

```bash
VITE_API_MOCK=0
VITE_API_KEY=<the back-end's API_KEY>
```

`npm run dev` proxies `/api` to `http://localhost:8000` (`VITE_API_PROXY` to change it). See
`.env.example` for every setting.

## What it calls

| Call | Used for |
|---|---|
| `POST /api/v1/tasks` (SSE) | Questions and briefs: one `step` event per agent step, then `done` with `{record, trace}` |
| `POST /api/v1/tasks/document` (SSE) | Document checks (multipart `file`, optional `instruction`) |
| `GET /api/v1/passages/{id}` | The source panel: passage, whole article, FR↔AR twin, `pdf_url` |
| `GET /api/v1/gazette/{file}` | The gazette page, at `#page=N` |

Shapes are in `src/api/types.ts` (they mirror the back-end's `legal/models.py` and
`agent/TRACES.md`). Citations are never parsed from model text: the back-end writes them from
passage metadata, and `src/lib/citations.ts` only turns its inline references into markers.

## Code

React 19 + TypeScript + Vite + Tailwind CSS 4, icons from Lucide. `npm run build` type-checks and
builds, `npm run lint` runs oxlint.

| Path | What |
|---|---|
| `src/App.tsx` | Shell: rail, header, thread, composer, side panel |
| `src/components/` | Composer, results (answer, findings, draft), side panel, small pieces |
| `src/api/` | Client, mock, types |
| `src/i18n.ts` | French and Arabic copy (Arabic is a first draft, to review) |
| `src/config.ts` | Every setting, from `VITE_*` env vars |

The display name comes from `VITE_APP_NAME` only (default "Legal Workbench"): the product name is
not chosen yet.
