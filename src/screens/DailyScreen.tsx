// DailyScreen.tsx
// The Daily Challenge at #/daily: loading → start → play → result, once per day.
// The game itself is played by SoloPlay with fixed daily settings; this screen picks today's
// questions, saves the finished result and shows DailyResult when today is already done.

import { useEffect, useState } from "react";
import { Button } from "../components/Button.tsx";
import { loadAllQuestions } from "../data/loadQuestions.ts";
import type { DailyResult as SavedDailyResult, Question } from "../data/types.ts";
import {
  countDailyStreak,
  DAILY_SECONDS_PER_QUESTION,
  pickDailyQuestions,
  toDateKey,
} from "../game/daily.ts";
import { summariseSoloGame, type SoloGameState, type SoloSettings } from "../game/soloGame.ts";
import { playSound } from "../sound/sounds.ts";
import { loadDailyHistory, saveDailyResult } from "../storage/storage.ts";
import { DailyResult } from "./DailyResult.tsx";
import { SoloPlay } from "./SoloPlay.tsx";

// The daily rules are the same for everyone, so the settings never change.
const DAILY_SETTINGS: SoloSettings = {
  secondsPerQuestion: DAILY_SECONDS_PER_QUESTION,
  answerType: "choice",
};

// Whether the question data is still loading, failed, or ready.
type LoadState =
  | { name: "loading" }
  | { name: "error"; message: string }
  | { name: "ready"; questions: Question[] };

// The saved result for a date, if that day's challenge was already finished.
function findSavedResult(dateKey: string): SavedDailyResult | undefined {
  return loadDailyHistory().find((saved) => saved.dateKey === dateKey);
}

// How many days in a row the daily was finished, from the saved history.
function currentStreak(todayKey: string): number {
  const dateKeys = loadDailyHistory().map((saved) => saved.dateKey);
  return countDailyStreak(dateKeys, todayKey);
}

// The Daily Challenge mode.
export function DailyScreen() {
  // Fixed when the screen opens, so a game across midnight saves under the day it started.
  const [dateKey, setDateKey] = useState(() => toDateKey(new Date()));
  const [savedResult, setSavedResult] = useState(() => findSavedResult(dateKey));
  const [isPlaying, setIsPlaying] = useState(false);
  const [loadState, setLoadState] = useState<LoadState>({ name: "loading" });
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let isCurrent = true;
    loadAllQuestions()
      .then((questions) => {
        if (isCurrent) {
          setLoadState({ name: "ready", questions });
        }
      })
      .catch((error: unknown) => {
        const message = error instanceof Error ? error.message : "Could not load the questions.";
        if (isCurrent) {
          setLoadState({ name: "error", message });
        }
      });
    // Leaving the screen before loading ends must not update a screen that is gone.
    return () => {
      isCurrent = false;
    };
  }, [loadAttempt]);

  function retryLoading() {
    setLoadState({ name: "loading" });
    setLoadAttempt((attempt) => attempt + 1);
  }

  // Saves the finished game. Quitting never reaches here, so it does not count as played.
  function finishGame(game: SoloGameState) {
    const summary = summariseSoloGame(game);
    const result = {
      dateKey,
      score: summary.score,
      totalTimeMs: summary.totalTimeMs,
      answers: summary.results,
    };
    saveDailyResult(result);
    if (summary.score === summary.total) {
      playSound("win");
    }
    setSavedResult(result);
    setIsPlaying(false);
  }

  // Called by the result's countdown at midnight: move on to the new day.
  function startNewDay() {
    const newDateKey = toDateKey(new Date());
    setDateKey(newDateKey);
    setSavedResult(findSavedResult(newDateKey));
  }

  if (loadState.name === "loading") {
    return (
      <main className="screen">
        <p className="muted" role="status">
          Loading today&apos;s questions…
        </p>
      </main>
    );
  }
  if (loadState.name === "error") {
    return (
      <main className="screen">
        <p className="error-message" role="alert">
          {loadState.message}
        </p>
        <div className="row">
          <Button variant="primary" onClick={retryLoading}>
            Try again
          </Button>
        </div>
      </main>
    );
  }
  // Same data and date always give the same questions, so a reloaded result can show them.
  const questions = pickDailyQuestions(loadState.questions, dateKey);
  if (savedResult !== undefined) {
    return (
      <DailyResult
        result={savedResult}
        questions={questions}
        streak={currentStreak(dateKey)}
        onNewDay={startNewDay}
      />
    );
  }
  if (isPlaying) {
    return (
      <SoloPlay
        questions={questions}
        settings={DAILY_SETTINGS}
        notes={[]}
        onFinish={finishGame}
        onQuit={() => setIsPlaying(false)}
      />
    );
  }
  return (
    <main className="screen fade-in">
      <header className="screen-header">
        <h1 className="screen-title">Daily Challenge</h1>
        <a className="link" href="#/">
          ← Home
        </a>
      </header>
      <p className="summary-score">{dateKey}</p>
      <p className="muted">
        {questions.length} multiple-choice questions, {DAILY_SECONDS_PER_QUESTION} seconds each, one
        try per day.
      </p>
      <p>Daily streak: {currentStreak(dateKey)}</p>
      <div className="row">
        <Button variant="primary" onClick={() => setIsPlaying(true)}>
          Start
        </Button>
      </div>
    </main>
  );
}
