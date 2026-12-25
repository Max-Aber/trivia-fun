# Rules for AI sessions working on Trivia-licious

The owner is not a JavaScript developer. Readability, simplicity and safety beat cleverness.

## Readable

- Every file starts with a 2–5 line plain-English header: what it does, who uses it, anything surprising.
- Every export has a one-line comment saying what it is for. Inside functions, comment the _why_.
- Spelled-out names (`timeLeftSeconds`, not `t`). Booleans read as questions (`isRevealed`).
- Plain `if` and `for…of`; no nested ternaries; functions under ~40 lines; small components.
- Named exports only. No magic numbers: limits live in a named constant block at the top of their file.

## Consistent

- TypeScript strict + `noUncheckedIndexedAccess`. No `any`, `@ts-ignore` or `!` assertions.
- Prettier (2 spaces, double quotes, semicolons, 100 columns) and ESLint with zero warnings.
- Function components and hooks only. CSS class names in kebab-case; colours only via theme
  variables (`var(--color-accent)`); hex values only in `src/styles/themes.css`.
- Dates are local `YYYY-MM-DD` from the helper in `src/game/daily.ts`.

## No bloat

- Build only what is asked. No wrappers, config objects with one user, or abstractions before two uses.
- No commented-out code, `console.log`, ownerless TODOs, unused files or exports.
- Follow the folder map in README.md. No `utils/`, `helpers/`, `lib/`, `common/` or `index.ts` re-exports.
- Split files that grow past ~250 lines and update the map.

## Boundaries and safety

- Only `src/storage/storage.ts` touches localStorage. Only `src/sync/tvChannel.ts` touches
  BroadcastChannel. Only `src/data/loadQuestions.ts` calls `fetch`. Only `src/accounts/` talks to
  Supabase; its library also keeps the sign-in token in localStorage by itself.
- Any database change goes in `supabase/schema.sql`, with row-level security, closed by default.
- `src/game/` is pure: no React, no browser APIs.
- Never use raw HTML (`dangerouslySetInnerHTML`, `innerHTML`, `eval`, `new Function`, …), or
  `alert`/`confirm`/`prompt`. ESLint enforces this.
- Validate every outside input with `src/data/validate.ts` (or `src/sync/tvMessages.ts`).
- Only the dependencies already in package.json. Pin exact versions. Never add one without asking.
- **Secrets:** any future key goes in environment variables and server-side code only, never in
  `src/` (everything in `src/` is shipped to the public). The Supabase _publishable_ key is not a
  secret; the `sb_secret_` key and Google client secret are.
- Never edit `data/questions/` unless the owner asks.
- Validators: `src/data/validate.ts` (API questions, typed input), `src/data/validateSaved.ts`
  (saved data), `src/sync/tvMessages.ts` (TV messages).

## Workflow

- Start every new step or change on its own branch (e.g. `feat/accounts`), never directly on
  `main`. Merge into `main` only when the owner says so: a push to `main` goes live.
- `npm run check` must pass before every commit. Never `--no-verify`.
- Small Conventional Commits: `feat(solo): …`, `fix(tv): …`, `docs: …`.
- Log non-obvious choices in `docs/DECISIONS.md`.
