# Decisions

Short log of choices the build instructions did not settle, and why.

- **Question files moved** from `questions/` to `data/questions/` (contents unchanged) to match the
  folder map.
- **TypeScript 6.0.3, not 7.** TypeScript 7 is the newest, but typescript-eslint (an allowed
  package) only supports TypeScript below 6.1.
- **`@types/node` 24.x** to match the Node 24 LTS target, not the newest 26.x types.
- **`.gitattributes` forces LF line endings** so Prettier's check passes on Windows checkouts.
- **`.prettierignore`** skips the question data, generated files and the lock file.
- **`ignore-scripts=true` works with every allowed package.** Vite 8 ships its native bundler as
  a normal optional package, so no install script is needed and no exception is required.
- **`.github/` is excluded from lint.** It holds an editor tool's files, not app code.
- **Validators split in two.** `src/data/validate.ts` checks questions and typed input;
  `src/data/validateSaved.ts` checks data read back from the device. One file would be over 250
  lines.
- **Symbol answers.** `normalise("@")` is empty, so answer comparisons fall back to the trimmed
  original text when normalising leaves nothing. Found through question `tec-0072`, which is correct.
- **TV message checks live in `src/sync/tvMessages.ts`**, as the Phase 3 plan says, not in
  `validate.ts`.
- **"Reset my history" also resets settings.** Section 6.6 says to clear everything under the prefix.
- **Host closing the window** sends a `tvState` message with an empty view, so the TV goes back to
  "Waiting for the host…" without a third message type.
- **No `predev`/`prebuild`/`pretest` scripts.** `ignore-scripts=true` in `.npmrc` (a security rule)
  also makes npm skip every `pre…` script, so the question build never ran. `dev`, `build` and
  `test` now start with `node scripts/build-questions.ts &&` instead, which does the same job.
- **Skip and Next question behave the same** in Game Master: both show a new question. Only the
  button label and key differ.
- **Personal bests use the number of questions actually played**, so a game capped to 14 saves
  under "14 questions".
- **Extra screen files.** Screens over ~250 lines were split: `SoloSetup`, `SoloPlay`,
  `SoloSummary`, `DailyResult`, `HostSetup`, `HostPlayers`, `HostPlay`, `HostQuestionArea`,
  `HostFinished`. The Daily Challenge reuses `SoloPlay` unchanged.
- **base.css split** into `base.css`, `controls.css`, `play.css`, `tv.css` and `motion.css`.
- **Esc inside a text box** does not open "Quit game?" (the rule "shortcuts never fire while typing,
  except Enter" wins). It works as soon as focus leaves the box.
- **Questions of a quit Individual game stay "played"**: they are recorded when the game starts.
- **Browser checks not done by the build session.** No browser could be driven, so the screens were
  checked by tests, a production build and `curl` on the preview headers. The manual checklist in
  `docs/TESTING.md` is still to run.

## Show choices button (Game Master)

The host can press **Show choices** (or C) to put the four choices on the TV when the room is
stuck. Choices start hidden on every new question. The setup checkbox "Always show the choices on
TV" (off by default) keeps the old behaviour. Games saved before this change resume using their
setup choice.

## Questions from The Trivia API (2026-12-23)

- **Free, keyless requests** straight from the browser. Its no-repeat "sessions" need a paid key,
  so the app records seen IDs itself.
- **Seen history is no longer reset by category.** If few unseen questions turn up, seen ones fill
  the gap and the screen says so.
- **At most 3 requests of 50 per game**, to stay well within the API's rate limit.
- **Typed mode skips "of these / of the following / which is not" questions**, which need choices.
- **A missing or very long explanation means no fun fact**, rather than dropping the question.
- **Game Master saves the whole current question**, so resuming needs no network and the question
  cannot change under a running game. (The API can look one up by ID; an earlier note here said it
  could not, which was wrong.) Games saved in the old format are discarded.
- **Daily Challenge keeps the old files for now**: everyone must get the same 10 questions, which
  needs a server. The old code sits in `src/data/localQuestions.ts` until then.
- **GitHub Pages publishing removed**; the site is on Cloudflare Pages, which applies our headers.

## Accounts (2026-12-24)

- **Supabase address and publishable key are written in `src/accounts/supabaseClient.ts`.** They
  are public by design, so environment variables would add setup without protecting anything.
- **PKCE sign-in**, so Google's reply does not collide with the `#/` screen addresses.
- **A new account takes over this browser's seen questions**, then history is kept in step.
- **History is capped at 10000 per account** and written only through a database function.
- **Nicknames are 3–20 plain letters, numbers, spaces, dots, - or _**, to stop look-alike names.

## Daily Challenge on the server (2026-12-25)

- **One set per date, made by the first player's request** (no timer job needed).
- **A new day starts at midnight on each player's clock**; the server accepts only dates that are
  "today" somewhere.
- **Guest games are never ranked.** Unclaimed guests are deleted after 7 days without playing.
- **Full questions are saved**, so a day's quiz cannot change or fail if the API does.
- **Tables are normalised**; scores, totals and streaks are calculated when asked.
- **Question files, their build step and the seeded picking were removed.** Earlier local Daily
  results are no longer shown.
