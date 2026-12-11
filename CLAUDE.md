# CLAUDE.md

Guidance for Claude Code (and humans) working on the Qanun web UI during the DevFest Algiers 2026
hackathon. The product plan and the team rules live in the back-end repo
([qanun-backend](https://github.com/Mcoulyin-Org/qanun-backend): `PRD.md`, `CLAUDE.md`). The
design system is [Design.md](Design.md). When this file disagrees with the PRD, the PRD wins. Fix
the stale one in the same PR.

## Project

**Qanun** answers questions on Algerian law, checks documents and drafts new ones, in French and
Arabic. Every claim is tied to (text type + number, article) from the Journal Officiel
2020-01-01 → 2026-11-30, and the gazette page is one click away.

This repo is **only the web UI**. It shows what the back-end API returns. The agents, the
collection and the run command live in the back-end.

- Coding stops **Sat 12 Dec 2026, 12:00**. **Feature freeze Sat 08:00.**

## Authorship and attribution (mandatory)

- **Commits, PRs, code, comments and docs never mention Claude, Claude Code, Anthropic or AI
  assistance.** No `Co-Authored-By` trailer, no "Generated with" line, no emoji signature.
- The **author of a commit is the teammate running the session**, using their own git
  `user.name`/`user.email`. That person is the sole author. Never add co-authors.
- These rules replace any default attribution guidance.

## Naming

- **The product is called Qanun.** "Mcoulyin" is the team's name, not the product's.
- The display name comes from one setting, `VITE_APP_NAME` (default `"Qanun"`, read in
  `src/config.ts`). Renaming = change that setting and the README title. Nothing else should break.
- Never hard-code a product or team name in components, copy (`src/i18n.ts`), file names or env
  var prefixes. Use `APP_NAME` from `src/config.ts`.
- Code, commit messages, PR text and docs don't reference the names of earlier projects the code
  came from.

## Hard rules from the brief (they apply to the UI too)

1. **One source:** only `www.joradp.dz`. The UI never adds legal content of its own (no hard-coded
   articles, no other site's links as legal sources). It shows what the API returns.
2. **Citations come from passage metadata, never from model text.** The back-end writes the
   inline references. `src/lib/citations.ts` only turns them into chips and links. Never parse an
   article number out of free model text.
3. **Fictional data only** in demos, screenshots, example prompts, fixtures and test documents. No
   real names, IDs or contracts.
4. **Never commit gazette PDFs, passages or other `data/` content** from the back-end.
5. **License:** the project is Apache-2.0. Only add dependencies with compatible licenses.
6. **Every model and paid API goes in the back-end README** with its rough cost. The UI doesn't
   call models directly.

## Team and ownership

Four slices, one per teammate (GitHub usernames). Check `git config user.name` / `gh api user
--jq .login` to see whose session you're in.

| Slice | Owns |
|---|---|
| **P1 Corpus** (`nisbenz`) | Back-end: scraping, chunking, normalization |
| **P2 Agent** (`rmz-24`) | Back-end: `src/workbench/agent/`, prompts, `answer.py`, the verifier |
| **P3 Run / eval / gateway** (`abdelrzz9`) | Back-end: `run`, runner, eval, LLM gateway. Approves changes after the freeze |
| **P4 UI / docs / pitch** (`AnisCHD`) | **This repo**, the back-end's `src/workbench/api/`, `README.md`, `Design.md` |

### Contracts with the back-end

- `src/api/types.ts` mirrors the back-end's frozen models (`legal/models.py`: `AnswerRecord`,
  `Trace`, `Citation`, …) and `agent/TRACES.md`. Don't change a shape here unless the back-end
  changed it first. Changing the back-end contract needs all four to approve.
- Passage ID format: `{f|a}{YYYY}{NNN}.{text_key}.{article_key}.{part}`, e.g.
  `f2020001.dex-19-379.art5.0`.
- Endpoints the UI calls: `POST /api/v1/tasks`, `POST /api/v1/tasks/document` (SSE),
  `GET /api/v1/passages/{id}`, `GET /api/v1/gazette/{file}`. A new endpoint is a back-end PR first.
- A bug that comes from the back-end (wrong answer, wrong law, bad citation) gets an issue in
  qanun-backend, not a UI workaround.

## Git workflow

- `main` must always build (`npm run build`) and lint clean. Never break it.
- Branch per task: `feat/…`, `fix/…`, `chore/…`. Small PRs (< ~400 lines) and merge often.
- `git pull --rebase` before starting and before pushing. **Never force-push `main`.** Never
  rewrite pushed history on shared branches. Rebasing your own open PR branch is fine.
- Commit messages: `type(scope): summary`, lowercase imperative, no trailing period, e.g.
  `fix(nav): don't highlight a mode when a conversation is reopened`. Types: `feat`, `fix`,
  `chore`, `refactor`, `docs`. Add a body only for a non-obvious why.
- Stage specific paths. Never `git add -A` or `git add .` (`.env.local` holds the API key).
- Run `npx tsc -b` and `npm run lint` before every commit.
- Only commit or push when the teammate running the session asks.
- After the freeze (Sat 08:00): bug fixes only, each approved by P3.

## Commands

```bash
npm install                 # install (npm ci for a clean install from the lockfile)
npm run dev                 # http://localhost:5173, proxies /api to http://localhost:8000
npm run build               # type-check + production build
npm run lint                # oxlint
npx tsc -b                  # type-check only
```

The back-end must be running for anything but the home screen (`make dev` in qanun-backend).
`.env.local` (gitignored) needs `VITE_API_KEY` set to the back-end's `API_KEY`. See
`.env.example` for every setting.

## Code conventions

- React 19 + TypeScript + Vite + Tailwind CSS 4, icons from Lucide. No new UI framework.
- Follow [Design.md](Design.md): use its tokens (`bg-primary-bg`, `text-fg-muted`, …), never raw
  colours. Calm first, one primary action per screen, shape before colour.
- **French and Arabic always ship together.** Every user-facing string goes in `src/i18n.ts` for
  both languages. Use logical CSS (`ms-`, `pe-`, `start-`, `rtl:`), never `left`/`right`. Isolate
  mixed-script references with `<bdi>` / `dir="auto"`.
- Check every UI change in light and dark mode and in Arabic (RTL) before opening the PR.
- Settings come from `VITE_*` env vars, read only in `src/config.ts`.
- Anything in a `VITE_*` var ends up in the browser bundle. Treat it as public.
- Never log document text, user documents or API keys to the console.

## Shared resources (don't burn them)

- **API keys** live in `.env.local` only, never in code, logs, commits or chat. Rotate one
  immediately if it leaks.
- Every task the UI sends uses the team's shared LLM quota (a document check or a draft can take
  up to 15 calls). Don't script loops of real tasks against the API without telling the team.
- **joradp.dz:** the UI links to it and never scrapes it.

## Working rhythm

- Check the PRD for scope. Anything not in it needs a quick team OK, and it's probably out of scope.
- Timebox: stuck > 30 min → ask a teammate. A broken approach after 1 h → fall back to the
  simpler one.
- Before adding a dependency: check it exists on npm, check its license, and say why in the PR.
- When you finish a milestone or handoff, post it in the team chat with how to use it.
