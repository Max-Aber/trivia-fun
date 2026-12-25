# Testing

## Automated tests

```sh
npm test         # builds the questions, then runs every test once (a few seconds)
npm run check    # type-check + lint + formatting + tests: run before every commit
```

Tests sit next to the file they test (`answerCheck.ts` → `answerCheck.test.ts`). They never use
the network. The daily test also locks in the question IDs for 2026-12-07, so an accidental change
to the daily rules (or to the questions) shows up as a failure. If you change questions on purpose,
update that list in `src/game/daily.test.ts`.

## Manual checklist

Run `npm run build` then `npm run preview`, open the address it prints, and tick these off.

### Individual

- [ ] Every timer (10/15/20/30 s, none), both answer types and every question count start a game.
- [ ] Letting the timer run out shows "Time's up" and counts as wrong.
- [ ] A typed answer with one typo (e.g. "Parris" for Paris) is accepted.
- [ ] "I was right" flips a wrong typed answer to correct.
- [ ] Summary shows the right score, time, best streak and missed questions.
- [ ] A personal best is saved, and beating it shows "New personal best!".
- [ ] Two games in a row in the same category don't repeat questions.
- [ ] With the network off, Start shows a friendly error and "Try again" works once back online.
- [ ] Typed games never ask "Which of these…".

### Daily Challenge

- [ ] Reloading shows the same 10 questions in the same order.
- [ ] After finishing, the screen shows the result, not a new game.
- [ ] "Copy result" copies the two-line text with the coloured squares.
- [ ] The countdown to the next challenge is shown and ticks.
- [ ] Changing the computer's date to tomorrow gives a new set.

### Game Master

- [ ] Add, rename and remove players; empty, too-long (25+) and duplicate names show messages.
- [ ] "Open TV window" opens the TV view in a new window.
- [ ] The TV shows the question (and options, if the toggle is on) but not the answer.
- [ ] Reveal shows the answer and fun fact on the TV.
- [ ] +1, −1 and Undo update the TV straight away; scores never go below 0.
- [ ] Skip shows a new question.
- [ ] Reaching the target shows the winner on both windows.
- [ ] Refreshing the host window mid-game offers "Resume game", which continues where it was.
- [ ] Closing the host window makes the TV say "Waiting for the host…".

### Everywhere

- [ ] Shortcuts: 1–4, Enter, Esc ("Quit game?"), ? (help); host R, S, N, Ctrl/Cmd+Z.
- [ ] Typing a player name or a typed answer does not trigger shortcuts.
- [ ] All six themes look right and are remembered after a reload.
- [ ] Sounds are off by default; turning them on plays tones.
- [ ] With "reduce motion" switched on in the operating system, animations stop.
- [ ] Phone width (360 px, use the browser's device toolbar): every screen fits, no sideways scroll.
- [ ] TV window at 1920×1080: the question is large and readable from a distance.
- [ ] In the preview, the Network panel shows the security headers and the Console shows no errors
      or Content Security Policy warnings on any screen, including the TV window.
- [ ] A private browsing window still plays (Home shows a note that nothing will be saved).

## Accounts

Use two Google accounts (the second in a private window).

- Sign in: the nickname screen opens; a taken name (any capitals) is refused.
- Play a few questions, sign in on another browser: they are not repeated there.
- Rename, sign out, sign in again: the new nickname is still there.
- "Delete account": the next sign-in asks for a nickname again.
- Signed out, all three game modes work as before.
