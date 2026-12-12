# Qanun: web UI

The web interface of Qanun, the Algerian legal workbench (DevFest Algiers 2026): ask a question, check a
document or draft one from a brief, in French or Arabic, and open the gazette passage behind every
citation in one click. The back-end, the agents and the run command live in
[qanun-backend](https://github.com/Mcoulyin-Org/qanun-backend); this repo only shows what its API
returns. It follows the "Atelier" design system (`Design.md`, kept by P4).

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
```

Configure `.env.local` to connect to the back-end (on port 8000 by default):

```
VITE_API_KEY=<the back-end's API_KEY>
```

`npm run dev` proxies `/api` to `http://localhost:8000` (`VITE_API_PROXY` to change it). See
`.env.example` for every setting.

## Prebuilt UI

`dist/` is the production build, committed for judging. Serve it with the back-end running on
port 8000:

```bash
npm run preview -- --port 5173   # http://localhost:5173, proxies /api to http://localhost:8000
```

Any static server that serves `dist/` and proxies `/api` to the back-end on `:8000` works too.
The build calls the API on the same origin (`/api`) and carries the judge `API_KEY` from
qanun-backend's committed `.env`.

Rebuild with `npm run build`. Vite inlines every `VITE_*` value into `dist/`, and `.env.local` is
loaded too, so set the judge values on the command line to keep a personal key out of the build:

```bash
VITE_API_KEY=<judge API_KEY> VITE_API_BASE= VITE_APP_NAME= VITE_INTERVIEW_MOCK= npm run build
```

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
| `src/api/` | Client, errors, types |
| `src/i18n.ts` | French and Arabic copy (Arabic is a first draft, to review) |
| `src/config.ts` | Every setting, from `VITE_*` env vars |

The display name comes from `VITE_APP_NAME` only (default "Qanun"), so a rename is one
setting plus this title.
