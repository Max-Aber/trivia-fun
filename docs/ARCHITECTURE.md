# Architecture

Trivia-licious is a static website. The game runs in the player's browser; there is no server of our
own. Optional accounts use Supabase (`src/accounts/`, database in `supabase/schema.sql`): sign-in,
a nickname, and the seen-question list kept in step between devices.

## How the pieces connect

```
The Trivia API                 questions for Individual and Game Master
        │                      (the Daily's are fetched by the server: see below)
        ▼
src/data/loadQuestions.ts      (the only fetch; every reply is checked)
        │
        ▼
src/game/*                     pure rules: pick questions, check answers, dates,
        │                      game reducers (soloGame, hostGame), stats
        ▼
src/screens/*                  what the player sees; dispatches actions to the reducers
        │
        ├──▶ src/storage/storage.ts      (the only localStorage access; every read checked)
        │
        └──▶ src/sync/tvChannel.ts       (the only BroadcastChannel access)
                 host window  ── tvState ──▶  TV window (#/tv)
                 host window  ◀── tvHello ──  TV window (asks for the current state)
```

## Daily Challenge

```
browser ──▶ create-daily function ──▶ Trivia API     (first player of a day only)
                    └──▶ save_daily_set (picks 4 easy, 4 medium, 2 hard, never used before)
browser ──▶ daily_start / daily_question / daily_answer ──▶ database (times and marks)
```

The browser gets one question at a time, without its answer or API ID. Scores, streaks and the
leaderboard are calculated from the stored answers, never saved as totals.

## The main ideas

- **Pure game rules.** `src/game/` has no React and no browser code, so every rule is tested
  quickly with Vitest and can be read on its own.
- **Reducers for game flow.** `soloGame.ts` (Individual) and `hostGame.ts` (Game Master)
  are each one function: _current state + action → new state_. Screens show the state and send
  actions such as `answer`, `timeUp`, `reveal` or `undo`.
- **One door per risky boundary.** Only `loadQuestions.ts` downloads, only `storage.ts` saves, only
  `tvChannel.ts` talks to the TV. Everything that comes in through those doors is checked by
  `src/data/validate.ts`, `src/data/validateSaved.ts` or `src/sync/tvMessages.ts`.
- **The TV only sees what it may show.** `buildTvView` in `tvMessages.ts` leaves out the answer and
  fun fact until the host presses Reveal.
- **Addresses after `#`.** `useHashRoute.ts` reads `#/solo`, `#/daily`, … so any static host works.
- **Themes are CSS variables.** `themes.css` has one block per theme; `main.tsx` sets
  `data-theme` on the page before the first paint.

## Folder map

```
src/main.tsx, App.tsx          start-up and screen choice (+ shortcut help panel)
src/screens/                   HomeScreen, SettingsScreen,
                               SoloScreen → SoloSetup / SoloPlay / SoloSummary,
                               DailyScreen → DailyStart / DailyPlay / DailyResult, StatsScreen,
                               HostScreen → HostSetup (→ HostPlayers) / HostPlay (→ HostQuestionArea,
                               HostFinished),
                               TvScreen
src/components/                pieces used by more than one screen
src/game/                      pure rules and reducers (+ tests)
src/data/                      types, categories, validators, question loader
src/storage/                   storage.ts
src/sync/                      tvChannel.ts, tvMessages.ts
src/sound/                     sounds.ts (Web Audio tones)
src/hooks/                     useHashRoute, useKeyboard, useCountdown, useHostQuestions
src/styles/                    themes.css (+ contrast test), base.css, controls.css,
                               play.css, tv.css, motion.css
```

Files that grew past ~250 lines were split: the extra `Solo*`, `Daily*` and `Host*` screen
files, `validateSaved.ts` (out of `validate.ts`) and the five style files.
