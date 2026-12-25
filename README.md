# Trivia-licious

A fast, good-looking trivia game for a group of friends, at https://trivia-licious.com. It runs in
the browser: no sign-up needed to play (Google sign-in is optional) and no server of our own. Questions come from
[The Trivia API](https://the-trivia-api.com) (free for non-commercial use, CC BY-NC 4.0). Three
ways to play:

- **Individual**: play alone; choose the timer, multiple choice or typed answers, how many
  questions, categories and difficulty. Personal bests are saved.
- **Daily Challenge**: the same 10 questions for everyone each day, once per day, with a shareable
  result and a streak.
- **Game Master**: one person hosts a room game; a second window on the TV shows the question and
  live scoreboard, and only shows the answer when the host presses Reveal.

## Run it

You need [Node.js 24](https://nodejs.org) or newer.

```sh
npm ci        # install the exact packages listed in package-lock.json
npm run dev   # start the local site, then open the address it prints
```

| Command           | What it does                                                             |
| ----------------- | ------------------------------------------------------------------------ |
| `npm run dev`     | Checks and builds the questions, starts the local site                   |
| `npm run build`   | Checks and builds the questions, type-checks, writes the site to `dist/` |
| `npm run preview` | Serves `dist/` with the same security headers as production              |
| `npm test`        | Builds the questions and runs every automated test once                  |
| `npm run check`   | Type-check + lint + formatting + tests. Must pass before every commit    |
| `npm run format`  | Fixes formatting                                                         |
| `npm run lint`    | Checks the code for mistakes and banned (unsafe) code                    |

## Test it

`npm test` runs the automated tests in a few seconds. `docs/TESTING.md` has a checklist for trying
every screen by hand.

## Questions

Individual and Game Master get their questions from The Trivia API, in the categories listed in
`src/data/categories.ts`. There is nothing to edit by hand.

**Temporary:** the Daily Challenge still uses the old files in `data/questions/`, checked by
`src/data/localQuestions.ts`. They go away when the Daily Challenge moves to a server. Changing
them can change some dates' questions; if `daily.test.ts` then fails, update its expected IDs.

## Where do I change…?

| What                                              | File                                                                                                       |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| The colours / themes                              | `src/styles/themes.css` (names in `src/data/validateSaved.ts`, labels in `src/screens/SettingsScreen.tsx`) |
| Layout, sizes, spacing                            | `src/styles/base.css`, `controls.css`, `play.css`, `tv.css`, `motion.css`                                  |
| The timer, answer-type and question-count choices | `TIMER_CHOICES` etc. at the top of `src/screens/SoloSetup.tsx`                                             |
| The daily rules (mix, seconds, seed)              | `DAILY_MIX` etc. at the top of `src/game/daily.ts`                                                         |
| The typo tolerance                                | Constants at the top of `src/game/answerCheck.ts`                                                          |
| Max players, name length, target points           | The limits block at the top of `src/data/validate.ts`                                                      |
| Target point choices (5, 10, 15…)                 | `TARGET_CHOICES` at the top of `src/screens/HostSetup.tsx`                                                 |
| The sounds                                        | `NOTES` and the constants at the top of `src/sound/sounds.ts`                                              |
| A screen's text                                   | That screen's file in `src/screens/` (e.g. `HomeScreen.tsx`)                                               |
| The shortcut help text                            | `src/components/ShortcutHelp.tsx`                                                                          |
| Category names and emoji                          | `src/data/categories.ts`                                                                                   |
| How questions are requested                       | The constants at the top of `src/data/loadQuestions.ts`                                                    |
| The Daily Challenge questions (temporary)         | `data/questions/<prefix>.json`                                                                             |
| Security headers                                  | `public/_headers`                                                                                          |

## How to read this code

- **Component**: a function that returns what to show on screen, written in JSX (HTML-like tags
  inside TypeScript). Example: `src/components/QuestionCard.tsx`.
- **Hook**: a function whose name starts with `use` and lets a component remember something or
  react to the outside world (time passing, key presses, the address). Example:
  `src/hooks/useKeyboard.ts`.
- **Reducer**: one function that takes the current state of a game and an action ("answer",
  "next", "undo") and returns the new state. The whole game flow lives in one readable place.
  Example: `src/game/soloGame.ts`.
- **Type**: a description of the shape of some data, like a form with named fields. TypeScript
  checks the code against it before the app runs. Example: `src/data/types.ts`.
- **Test**: a small program that runs our code with known inputs and checks the outputs, so
  mistakes show up before players see them. Example: `src/game/answerCheck.test.ts`.

Every file starts with a few lines saying what it does. `docs/ARCHITECTURE.md` shows how the pieces
connect.

## Folder map

```
supabase/            schema.sql: the database for accounts and its access rules.
data/questions/      Old question files, used only by the Daily Challenge (temporary).
scripts/             build-questions.ts: checks the questions, writes slim copies (+ its test)
public/              _headers (security), favicon.svg, questions/ (GENERATED, not in git)
docs/                ARCHITECTURE, DECISIONS, SECURITY, TESTING
src/main.tsx         Starts React, applies the saved theme
src/App.tsx          Picks the screen from the address (#/solo, #/daily, …) + shortcut help
src/screens/         One file per screen; big screens are split:
                     SoloScreen → SoloSetup, SoloPlay, SoloSummary
                     DailyScreen → DailyResult (and reuses SoloPlay)
                     HostScreen → HostSetup (→ HostPlayers), HostPlay (→ HostQuestionArea,
                     HostFinished); AccountScreen (→ NicknameForm); PrivacyScreen; TvScreen; HomeScreen;
                     SettingsScreen
src/components/      Pieces used by more than one screen (buttons, question card, pickers, …)
src/game/            Pure game rules and reducers (no React, no browser). Fully tested.
src/data/            Types, categories, validators (validate.ts, validateSaved.ts), loader
src/storage/         storage.ts: the only file that touches localStorage
src/accounts/        The only code that talks to Supabase: sign-in, nickname, synced history
src/sync/            tvChannel.ts (BroadcastChannel) and tvMessages.ts (what the TV may see)
src/sound/           sounds.ts: sound effects made in code
src/hooks/           useHashRoute, useKeyboard, useCountdown, useHostQuestions
src/styles/          themes.css (colours) + base, controls, play, tv, motion (layout)
```

## Accounts

Optional Google sign-in through Supabase. To set up the database, paste `supabase/schema.sql` into
the Supabase SQL Editor and run it; run it again whenever the file changes.

## Deploy

Cloudflare Pages builds and publishes every push to `main` to https://trivia-licious.com.

- Build command: `npm run build`; output directory: `dist`; environment variable
  `NODE_VERSION` = `24`.
- Security headers come from `public/_headers`. Check them with
  `curl -I https://trivia-licious.com`.
