# Security

## The honest threat model

Trivia-licious is a static site. Playing needs no account. Optional accounts use Supabase for
Google sign-in and a database, so there is now some personal data to protect: see "Accounts" below.
The other risks, and how each is handled:

| Risk                         | Where it could come from                              | Defence                                                                        |
| ---------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------ |
| Script injection (XSS)       | Question text, player names, stored data, TV messages | React text rendering only; strict Content Security Policy; every input checked |
| Malicious or broken packages | npm dependencies                                      | Tiny pinned dependency list, lock file, `npm audit`, no install scripts        |
| Clickjacking                 | Another site framing ours                             | `frame-ancestors 'none'`                                                       |
| Tampered stored data         | Someone editing localStorage                          | Every read checked; bad values fall back to defaults                           |
| Fake TV messages             | Another tab on the same site                          | Every message checked; the TV only displays                                    |
| Cheating                     | Players reading answers in the downloaded files       | Accepted limit for v1 (below)                                                  |

### About cheating ("client-trusted scoring")

Everything runs in the browser, so a determined player can always find the answers in the
downloaded question files or edit their own personal best. In v1 this only affects their own
device: there is no shared leaderboard to cheat on, and Daily Challenge comparisons are on honour,
like Wordle. We deliberately do **not** obfuscate or "encrypt" answers: that would add code without
adding real security. The real fix comes with a server in v2 (see the end of this file).

## Protections in place

1. **No raw HTML, ever.** All text (questions, names, fun facts) is rendered as React text.
   `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`,
   `eval`, `new Function`, string `setTimeout`/`setInterval`, `alert`, `confirm` and `prompt` all
   fail the lint (`eslint.config.js`: `no-restricted-syntax`, `no-restricted-properties`,
   `no-restricted-globals`, `no-eval`, `no-implied-eval`, `no-new-func`).
2. **Content Security Policy and security headers** in `public/_headers` for every path (Cloudflare
   Pages and Netlify read this file). `npm run preview` sends the same headers: `vite.config.ts`
   reads them from `_headers`, so there is only one copy. The built `index.html` has no inline
   script or style. The TV window opens with `window.open(url, "trivia-fun-tv", "noopener")` and
   syncs over BroadcastChannel, so `Cross-Origin-Opener-Policy: same-origin` does not break it.
3. **Input checked at every boundary**, each with tests:
   | Boundary                                                             | Checked by                                                      | Tests                                         |
   | -------------------------------------------------------------------- | --------------------------------------------------------------- | --------------------------------------------- |
   | Question files                                                       | `scripts/build-questions.ts` (build), `validate.ts` (runtime)   | `build-questions.test.ts`, `validate.test.ts` |
   | localStorage reads                                                   | `src/data/validateSaved.ts` via `storage.ts`                    | `validateSaved.test.ts`, `storage.test.ts`    |
   | TV messages                                                          | `parseTvMessage` in `src/sync/tvMessages.ts`                    | `tvMessages.test.ts`, `tvChannel.test.ts`     |
   | Player names                                                         | `checkPlayerName` (trim, 1–24, no control chars, no duplicates) | `validate.test.ts`                            |
   | Target points                                                        | `parseTargetPoints` (whole number 1–100)                        | `validate.test.ts`                            |
   | Typed answers                                                        | `cleanTypedAnswer` (max 100 characters)                         | `validate.test.ts`, `answerCheck.test.ts`     |
   | Inputs also have `maxLength`, but the code never relies on it alone. |
4. **Two external services.** The site loads its own files, asks The Trivia API for questions and
   talks to Supabase for accounts, nothing else: no analytics, trackers, CDNs, embeds or web fonts. `connect-src` enforces this.
   Only `loadQuestions.ts` calls `fetch`, and every reply is checked by `validate.ts`. The API
   sees each player's IP address and the categories asked for, but nothing we save.
5. **No secrets in the app.** The Supabase publishable key is public by design. `.env*` (except `.env.example`) is in `.gitignore`, and
   `CLAUDE.md` says any future key goes in environment variables and server code only, never in
   `src/`, because everything in `src/` is public.
6. **Dependency hygiene.** Exact versions, committed `package-lock.json`, install with `npm ci`,
   `ignore-scripts=true` in `.npmrc` (no package needs an install script; see DECISIONS.md),
   `npm audit --audit-level=moderate` clean.
7. **Links.** The only external links are the question credit on the home screen. Every external
   link must use `rel="noopener noreferrer"`.
8. **The TV never sees the answer early.** `buildTvView` only adds the answer and fun fact after
   Reveal; before that the message has no such fields at all, so developer tools on the TV show
   nothing. (Once the host presses "Show choices", the answer is one of the four options, as it should be.)

## Accounts

| What                  | Protection                                                                          |
| --------------------- | ----------------------------------------------------------------------------------- |
| Passwords             | None: Google sign-in only                                                           |
| Email, Google profile | Held in Supabase's private sign-in table; no app table copies them                  |
| Other players' data   | Row-level security: you reach only your own rows; signed-out visitors reach nothing |
| Filling the database  | History is written only through a function, capped at 10000 rows per account        |
| Impersonation         | Nicknames are unique ignoring capitals, plain letters and numbers only              |
| Deleting data         | "Delete account" removes the sign-in record; profile and history go with it         |

All rules are in `supabase/schema.sql`. They were tried on 2026-12-24 against a local Postgres
stand-in (another player and a signed-out visitor could not read or change anything). They still
need the same test on the real project with two accounts.

The sign-in token is kept in localStorage by the Supabase library, so a script injection would be
serious; this is why the raw-HTML ban and Content Security Policy matter.

Rate limiting of sign-in is Supabase's. The database functions have no per-minute limit of our own.

## Security review — 2026-12-07

A read-only reviewer checked the code against everything above.

- Banned APIs: none found in `src/` or `scripts/`; the lint rules cover them.
- Headers: present in `public/_headers` and returned by `npm run preview` (checked with `curl -I`).
- Built `dist/index.html`: one external module script, no inline script or style.
- Boundaries: `fetch` only in `loadQuestions.ts`, localStorage only in `storage.ts`,
  BroadcastChannel only in `tvChannel.ts`; every boundary above has a validator and tests.
- TV: answer and fun fact only after Reveal, including on resume and in reply to `tvHello`. The
  TV cannot change scores.
- `npm audit --audit-level=moderate`: 0 vulnerabilities. Direct dependencies are exactly the
  allowed list, all pinned.

Findings (all low severity, all fixed with tests):

1. A hand-edited saved Game Master game could hold scores below 0 or above the target. The TV
   rejects such scores, so it would stay on "Waiting for the host…". Saved games are now replayed
   and rejected if any score leaves 0…target.
2. A saved `questionsAsked` could exceed the TV's limit, with the same effect. Both now share
   `MAX_QUESTIONS_ASKED`.
3. A saved game with fewer than 2 players or no categories or difficulties could resume into a dead
   end. Those saves are now rejected.

Not yet checked by hand: the browser Network and Console panels in all three modes and the TV
window (no browser was available to the build session). This is in the manual checklist in
`docs/TESTING.md`.

## Rules for what is not built yet

When shared leaderboards or phone buzzers are added:

- Scores are calculated on the server from the player's answers, never accepted from the browser.
- Answers are never sent to the browser before the question closes.
- Rate limit every endpoint per IP address and per account.
- CSRF protection: same-site cookies plus a token or an Origin check.
- Secrets live in server environment variables only.
- Row-level security if using Supabase, or security rules if using Firebase.
