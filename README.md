# Trivia Fun

A fast, good-looking trivia game for a group of friends. It runs entirely in the browser:
no sign-up, no server, no database. Play alone, host a game on the TV, or do the Daily Challenge.

## Run it

You need [Node.js 24](https://nodejs.org) or newer.

```sh
npm ci        # install the exact packages listed in package-lock.json
npm run dev   # start the local site, then open the address it prints
```

| Command           | What it does                                           |
| ----------------- | ------------------------------------------------------ |
| `npm run dev`     | Builds the questions and starts the local site         |
| `npm run build`   | Builds the questions, type-checks, writes `dist/`      |
| `npm run preview` | Serves `dist/` with the production security headers    |
| `npm test`        | Runs the automated tests                               |
| `npm run check`   | Type-check + lint + formatting + tests (before commit) |
| `npm run format`  | Fixes formatting                                       |

## Folder map

```
data/questions/      MASTER question files (with sources). Edit questions here.
scripts/             build-questions.ts: validates the questions, writes slim copies
public/              _headers (security), favicon, questions/ (GENERATED, not in git)
docs/                ARCHITECTURE, DECISIONS, SECURITY, TESTING
src/main.tsx         Starts React, applies the saved theme
src/App.tsx          Picks the screen from the address (#/solo, #/daily, …)
src/screens/         One file per screen
src/components/      Pieces used by more than one screen
src/game/            Pure game rules (no React, no browser). Fully tested.
src/data/            Question types, categories, validators, question loader
src/storage/         The only file that touches localStorage
src/sync/            Host ⇄ TV messages (BroadcastChannel)
src/sound/           Sound effects made in code
src/hooks/           Small reusable React hooks
src/styles/          base.css (layout) and themes.css (colours)
```
