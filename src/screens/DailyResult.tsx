// DailyResult.tsx
// The Daily Challenge result: score, time, streak, the 10 questions with right/wrong marks,
// a "Copy result" button and a live countdown to the next challenge.
// Used by DailyScreen after finishing, or when today's result was already saved.

import { useEffect, useState } from "react";
import { Button } from "../components/Button.tsx";
import type { DailyResult as SavedDailyResult, ShownQuestion } from "../data/types.ts";
import { formatDailyShareText, millisecondsUntilNextDay, toDateKey } from "../game/daily.ts";
import { findBestStreak, formatDuration } from "../game/stats.ts";

const COUNTDOWN_TICK_MS = 1000;

// Turns milliseconds into "HH:MM:SS" for the countdown.
function formatCountdown(totalMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(totalMs / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds].map((part) => String(part).padStart(2, "0")).join(":");
}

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

// The result screen for one day's challenge.
export function DailyResult({
  result,
  questions,
  streak,
  onNewDay,
}: {
  result: SavedDailyResult;
  questions: ShownQuestion[];
  streak: number;
  onNewDay: () => void;
}) {
  const shareText = formatDailyShareText(result.dateKey, result.answers, result.totalTimeMs);
  return (
    <main className="screen fade-in">
      <header className="screen-header">
        <h1 className="screen-title">Daily {result.dateKey}</h1>
        <a className="link" href="#/">
          ← Home
        </a>
      </header>
      <p className="summary-score">
        {result.score} / {result.answers.length}
      </p>
      <dl className="summary-stats">
        <div>
          <dt>Total time</dt>
          <dd>{formatDuration(result.totalTimeMs)}</dd>
        </div>
        <div>
          <dt>Best streak</dt>
          <dd>{findBestStreak(result.answers)}</dd>
        </div>
        <div>
          <dt>Daily streak</dt>
          <dd>{streak}</dd>
        </div>
      </dl>
      <ol className="missed-list">
        {questions.map((shown, index) => {
          const isCorrect = result.answers[index] === true;
          return (
            <li key={shown.question.id}>
              <span className={isCorrect ? "result-correct" : "result-wrong"}>
                {isCorrect ? "✓ Right" : "✗ Wrong"}
              </span>{" "}
              {shown.question.question} <strong>{shown.question.answer}</strong>
            </li>
          );
        })}
      </ol>
      <CopyResultButton shareText={shareText} />
      <NextChallengeCountdown dateKey={result.dateKey} onNewDay={onNewDay} />
    </main>
  );
}
