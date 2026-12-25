// DailyStart.tsx
// What a player sees before today's Daily Challenge: the rules, the choice to sign in or play
// as a guest, and today's leaderboard.

import { useState } from "react";
import { signInWithGoogle } from "../accounts/accountApi.ts";
import { startDaily } from "../accounts/dailyApi.ts";
import { Button } from "../components/Button.tsx";
import { Leaderboard } from "../components/Leaderboard.tsx";
import { DAILY_SECONDS_PER_QUESTION } from "../game/daily.ts";

// The start screen. isResuming means an attempt was left part-way.
export function DailyStart(props: {
  dateKey: string;
  isGuest: boolean;
  isResuming: boolean;
  onStarted: () => void;
}) {
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState("");

  function start() {
    setIsStarting(true);
    setError("");
    startDaily(props.dateKey)
      .then(props.onStarted)
      .catch(() => {
        setError("Could not start today's quiz. Try again soon.");
        setIsStarting(false);
      });
  }

  const newLabel = props.isGuest ? "Play as guest" : "Start";
  const startLabel = props.isResuming ? "Carry on" : newLabel;
  // Signing in part-way would not get a guest game ranked, so it is not offered then.
  const canSignIn = props.isGuest && !props.isResuming;
  return (
    <main className="screen fade-in">
      <header className="screen-header">
        <h1 className="screen-title">Daily Challenge</h1>
        <a className="link" href="#/">
          ← Home
        </a>
      </header>
      <p className="summary-score">{props.dateKey}</p>
      <p className="muted">
        The same 10 questions for everyone, {DAILY_SECONDS_PER_QUESTION} seconds each, one try per
        day.
      </p>
      {canSignIn && <p>Sign in first to appear on the leaderboard. Guest scores are not ranked.</p>}
      <div className="row">
        <Button variant="primary" onClick={start} disabled={isStarting}>
          {startLabel}
        </Button>
        {canSignIn && (
          <Button onClick={() => signInWithGoogle().catch(() => setError("Could not sign in."))}>
            Sign in
          </Button>
        )}
      </div>
      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}
      <Leaderboard dateKey={props.dateKey} />
    </main>
  );
}
