// stats.ts
// Numbers shown on the results screen: score, best streak, total time, and personal bests.
// Used by the Individual game and the Daily Challenge.

import type { AnswerType, PersonalBest } from "../data/types.ts";

// How many answers were correct.
export function countScore(answers: readonly boolean[]): number {
  let score = 0;
  for (const isCorrect of answers) {
    if (isCorrect) {
      score++;
    }
  }
  return score;
}

// The longest run of correct answers in a row (a run at the very end counts too).
export function findBestStreak(answers: readonly boolean[]): number {
  let bestStreak = 0;
  let currentStreak = 0;
  for (const isCorrect of answers) {
    if (isCorrect) {
      currentStreak++;
      bestStreak = Math.max(bestStreak, currentStreak);
    } else {
      currentStreak = 0;
    }
  }
  return bestStreak;
}

// Shows a duration as minutes:seconds, e.g. "1:42" or "0:07"; an hour shows as "60:00".
export function formatDuration(totalMs: number): string {
  const totalSeconds = Math.floor(Math.max(0, totalMs) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

// The name a personal best is saved under, e.g. "choice-10".
export function personalBestKey(answerType: AnswerType, questionCount: number): string {
  return `${answerType}-${questionCount}`;
}

// True when the result beats the saved best: higher score wins, and on a tie the faster time wins.
export function isNewPersonalBest(result: PersonalBest, saved: PersonalBest | undefined): boolean {
  if (saved === undefined) {
    return true;
  }
  if (result.score !== saved.score) {
    return result.score > saved.score;
  }
  return result.totalTimeMs < saved.totalTimeMs;
}
