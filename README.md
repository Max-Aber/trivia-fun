# Trivia Fun

A fast, good-looking trivia game for a group of friends. It runs entirely in the browser: no
sign-up, no server, no database. Three ways to play:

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

## Add or edit questions

Questions live in `data/questions/`, one file per category (`gen.json`, `sci.json`, …). Edit them
there, never in `public/questions/` (that folder is rebuilt every time).

Each question needs every field shown below, and nothing else:

```json
{
  "id": "gen-0101",
  "question": "What is the official currency of Japan?",
  "answer": "Yen",
  "acceptedAnswers": ["Japanese yen", "JPY"],
  "wrongOptions": ["Won", "Yuan", "Baht"],
  "category": "General Knowledge",
  "difficulty": "easy",
  "funFact": "Japan's 1-yen coin weighs exactly 1 gram.",
  "sources": ["https://en.wikipedia.org/wiki/1_yen_coin"],
  "timeSensitive": false
}
```

- `id` starts with the file name and has 4 digits, and is never reused or changed.
- Exactly 3 `wrongOptions`, none of them equal to the answer.
- `difficulty` is `easy`, `medium` or `hard`.
- `sources` and `timeSensitive` are for editors and are never sent to players.

Run `npm test`. If anything is wrong, the message names the question ID and the problem. Changing
questions can change the Daily Challenge for some dates; if `daily.test.ts` then fails, update the
expected IDs in that test.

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
| The questions                                     | `data/questions/<prefix>.json`                                                                             |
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
data/questions/      MASTER question files (with sources). Edit questions here.
scripts/             build-questions.ts: checks the questions, writes slim copies (+ its test)
public/              _headers (security), favicon.svg, questions/ (GENERATED, not in git)
docs/                ARCHITECTURE, DECISIONS, SECURITY, TESTING
src/main.tsx         Starts React, applies the saved theme
src/App.tsx          Picks the screen from the address (#/solo, #/daily, …) + shortcut help
src/screens/         One file per screen; big screens are split:
                     SoloScreen → SoloSetup, SoloPlay, SoloSummary
                     DailyScreen → DailyResult (and reuses SoloPlay)
                     HostScreen → HostSetup (→ HostPlayers), HostPlay (→ HostQuestionArea,
                     HostFinished); TvScreen; HomeScreen; SettingsScreen
src/components/      Pieces used by more than one screen (buttons, question card, pickers, …)
src/game/            Pure game rules and reducers (no React, no browser). Fully tested.
src/data/            Types, categories, validators (validate.ts, validateSaved.ts), loader
src/storage/         storage.ts: the only file that touches localStorage
src/sync/            tvChannel.ts (BroadcastChannel) and tvMessages.ts (what the TV may see)
src/sound/           sounds.ts: sound effects made in code
src/hooks/           useHashRoute, useKeyboard, useCountdown
src/styles/          themes.css (colours) + base, controls, play, tv, motion (layout)
```

## Deploy to Cloudflare Pages

1. Push this repository to GitHub.
2. In the Cloudflare dashboard: **Workers & Pages → Create → Pages → Connect to Git**, and pick the
   repository.
3. Build settings:
   - Framework preset: **None**
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Environment variable: `NODE_VERSION` = `24`
4. Save and deploy. Every push to `main` deploys again automatically.
5. After the first deploy, check the security headers: open the site, open the browser's developer
   tools → **Network**, reload, click the first request (the page itself) and check that the
   response headers include `Content-Security-Policy`, `X-Content-Type-Options`,
   `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy` and
   `Strict-Transport-Security`. Or run `curl -I https://<your-site>.pages.dev`. The **Console**
   should show no errors on any screen.

Netlify works the same way: it reads the same `public/_headers` file.

## Publish on GitHub Pages

`.github/workflows/pages.yml` builds and publishes the site on every push to `main`, at
https://max-aber.github.io/trivia-fun/. One-time setup: **Settings → Pages → Source → GitHub
Actions**. GitHub Pages cannot send the headers in `public/_headers`, so the site there has less
browser protection than on Cloudflare Pages.
