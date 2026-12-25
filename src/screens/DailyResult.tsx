// DailyResult.tsx
// The Daily Challenge result: score, time, streak, the 10 questions with right/wrong marks,
// a "Copy result" button, the leaderboard and a countdown to the next challenge.
// Guests are invited to sign up so their streak is kept.

import { useCallback, useEffect, useState } from "react";
import { signInWithGoogle } from "../accounts/accountApi.ts";
import { loadDailyOutcome } from "../accounts/dailyApi.ts";
import { Button } from "../components/Button.tsx";
import { Leaderboard } from "../components/Leaderboard.tsx";
import type { DailyOutcome } from "../data/validateDaily.ts";
import { formatDailyShareText, millisecondsUntilNextDay, toDateKey } from "../game/daily.ts";
import { findBestStreak, formatCountdown, formatDuration } from "../game/stats.ts";
import { useLoaded } from "../hooks/useLoaded.ts";

const COUNTDOWN_TICK_MS = 1000;

// "Next challenge in HH:MM:SS", updated every second; calls onNewDay once the date changes.
function NextChallengeCountdown({ dateKey, onNewDay }: { dateKey: string; onNewDay: () => void }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timerId = setInterval(() => {
      const current = new Date();
      if (toDateKey(current) !== dateKey) {
        onNewDay();
        return;
      }
      setNow(current);
    }, COUNTDOWN_TICK_MS);
    return () => clearInterval(timerId);
  }, [dateKey, onNewDay]);
  return (
    <p className="muted">Next challenge in {formatCountdown(millisecondsUntilNextDay(now))}</p>
  );
}

// Copies the share text; if the clipboard is blocked, shows it to copy by hand.
function CopyResultButton({ shareText }: { shareText: string }) {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  }

  return (
    <div className="stack">
      <div className="row">
        <Button variant="primary" onClick={() => void copy()}>
          Copy result
        </Button>
        <span aria-live="polite">{copyState === "copied" ? "Copied!" : ""}</span>
      </div>
      {copyState === "failed" && (
        <label className="field">
          <span className="field-label">Could not copy. Select the text and copy it:</span>
          <textarea className="text-input" readOnly value={shareText} rows={2} />
        </label>
      )}
    </div>
  );
}

// Score, time and streaks.
function Numbers({ outcome }: { outcome: DailyOutcome }) {
  return (
    <>
      <p className="summary-score">
        {outcome.score} / {outcome.review.length}
      </p>
      <dl className="summary-stats">
        <div>
          <dt>Total time</dt>
          <dd>{formatDuration(outcome.totalTimeMs)}</dd>
        </div>
        <div>
          <dt>Best streak</dt>
          <dd>{findBestStreak(outcome.review.map((item) => item.isCorrect))}</dd>
        </div>
        <div>
          <dt>Daily streak</dt>
          <dd>{outcome.streak}</dd>
        </div>
      </dl>
    </>
  );
}

// Shown to guests after finishing.
function SignUpPrompt() {
  return (
    <section className="stack">
      <p>
        <strong>Create a free account to start tracking your stats and streaks.</strong>
      </p>
      <p className="muted">You need one to track your stats online.</p>
      <div className="row">
        <Button variant="primary" onClick={() => void signInWithGoogle().catch(() => {})}>
          Sign in with Google
        </Button>
      </div>
    </section>
  );
}

// Everything shown once the result has loaded.
function Outcome({ outcome, dateKey }: { outcome: DailyOutcome; dateKey: string }) {
  const marks = outcome.review.map((item) => item.isCorrect);
  return (
    <>
      <Numbers outcome={outcome} />
      <ol className="missed-list">
        {outcome.review.map((item) => (
          <li key={item.question}>
            <span className={item.isCorrect ? "result-correct" : "result-wrong"}>
              {item.isCorrect ? "✓ Right" : "✗ Wrong"}
            </span>{" "}
            {item.question} <strong>{item.answer}</strong>
          </li>
        ))}
      </ol>
      <CopyResultButton shareText={formatDailyShareText(dateKey, marks, outcome.totalTimeMs)} />
    </>
  );
}

// The result screen for one day's challenge.
export function DailyResult(props: { dateKey: string; isGuest: boolean; onNewDay: () => void }) {
  const { dateKey } = props;
  const load = useCallback(() => loadDailyOutcome(dateKey), [dateKey]);
  const { state, retry } = useLoaded(load);
  return (
    <main className="screen fade-in">
      <header className="screen-header">
        <h1 className="screen-title">Daily {dateKey}</h1>
        <a className="link" href="#/">
          ← Home
        </a>
      </header>
      {state.name === "loading" && <p className="muted">Loading your result…</p>}
      {state.name === "failed" && (
        <div className="row">
          <span className="field-error">Could not load your result.</span>
          <Button onClick={retry}>Try again</Button>
        </div>
      )}
      {state.name === "ready" && <Outcome outcome={state.value} dateKey={dateKey} />}
      {props.isGuest ? <SignUpPrompt /> : <a href="#/stats">See your stats</a>}
      <Leaderboard dateKey={dateKey} />
      <NextChallengeCountdown dateKey={dateKey} onNewDay={props.onNewDay} />
    </main>
  );
}
