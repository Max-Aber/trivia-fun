// validateDaily.ts
// The shapes of the Daily Challenge replies from our database, and the checks on them.
// Each parse function returns null when a reply is not what the app expects.

import type { Difficulty } from "./types.ts";
import { DIFFICULTIES, isRecord, isStringArray } from "./validate.ts";

// The question on screen. It carries no ID and no answer.
export interface DailyQuestion {
  position: number;
  question: string;
  category: string;
  difficulty: Difficulty;
  choices: string[];
  secondsLeft: number;
}

// What the server says after an answer.
export interface DailyVerdict {
  correctChoice: string;
  explanation: string;
  isCorrect: boolean;
  isTimeUp: boolean;
}

// One question in the finished quiz's review.
export interface ReviewedQuestion {
  question: string;
  answer: string;
  isCorrect: boolean;
}

// A finished quiz.
export interface DailyOutcome {
  score: number;
  totalTimeMs: number;
  streak: number;
  review: ReviewedQuestion[];
}

// One row of the public leaderboard.
export interface LeaderboardRow {
  place: number;
  nickname: string;
  score: number;
  totalTimeMs: number;
  streak: number;
  isYou: boolean;
}

// Right answers out of questions seen, for one category or difficulty.
export interface Tally {
  name: string;
  correct: number;
  total: number;
}

// The signed-in player's Daily numbers.
export interface DailyStats {
  played: number;
  streak: number;
  bestScore: number | null;
  bestTimeMs: number | null;
  byCategory: Tally[];
  byDifficulty: Tally[];
  history: { date: string; score: number; totalTimeMs: number }[];
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

// Parses every item of a list, or returns null if any item is wrong.
function parseList<T>(value: unknown, parseItem: (item: unknown) => T | null): T[] | null {
  if (!Array.isArray(value)) {
    return null;
  }
  const items: T[] = [];
  for (const raw of value) {
    const item = parseItem(raw);
    if (item === null) {
      return null;
    }
    items.push(item);
  }
  return items;
}

// Checks a question reply.
export function parseDailyQuestion(value: unknown): DailyQuestion | null {
  if (!isRecord(value)) return null;
  const { position, question, category, choices, secondsLeft } = value;
  const difficulty = DIFFICULTIES.find((name) => name === value.difficulty);
  if (!isCount(position) || !isCount(secondsLeft) || difficulty === undefined) return null;
  if (typeof question !== "string" || typeof category !== "string") return null;
  if (!isStringArray(choices) || choices.length !== 4) return null;
  return { position, question, category, difficulty, choices, secondsLeft };
}

// Checks the reply to an answer.
export function parseDailyVerdict(value: unknown): DailyVerdict | null {
  if (!isRecord(value)) return null;
  const { correctChoice, explanation, isCorrect, isTimeUp } = value;
  if (typeof correctChoice !== "string" || typeof explanation !== "string") return null;
  if (typeof isCorrect !== "boolean" || typeof isTimeUp !== "boolean") return null;
  return { correctChoice, explanation, isCorrect, isTimeUp };
}

function parseReviewed(value: unknown): ReviewedQuestion | null {
  if (!isRecord(value)) return null;
  const { question, answer, isCorrect } = value;
  if (typeof question !== "string" || typeof answer !== "string") return null;
  return typeof isCorrect === "boolean" ? { question, answer, isCorrect } : null;
}

// Checks a finished quiz.
export function parseDailyOutcome(value: unknown): DailyOutcome | null {
  if (!isRecord(value)) return null;
  const { score, totalTimeMs, streak } = value;
  const review = parseList(value.review, parseReviewed);
  if (!isCount(score) || !isCount(totalTimeMs) || !isCount(streak) || review === null) return null;
  return { score, totalTimeMs, streak, review };
}

function parseRow(value: unknown): LeaderboardRow | null {
  if (!isRecord(value)) return null;
  const { place, nickname, score, totalTimeMs, streak, isYou } = value;
  if (!isCount(place) || !isCount(score) || !isCount(totalTimeMs) || !isCount(streak)) return null;
  if (typeof nickname !== "string" || typeof isYou !== "boolean") return null;
  return { place, nickname, score, totalTimeMs, streak, isYou };
}

// Checks the leaderboard.
export function parseLeaderboard(value: unknown): LeaderboardRow[] | null {
  return parseList(value, parseRow);
}

function parseTally(value: unknown): Tally | null {
  if (!isRecord(value)) return null;
  const { name, correct, total } = value;
  if (typeof name !== "string" || !isCount(correct) || !isCount(total)) return null;
  return { name, correct, total };
}

function parseDay(value: unknown): DailyStats["history"][number] | null {
  if (!isRecord(value)) return null;
  const { date, score, totalTimeMs } = value;
  if (typeof date !== "string" || !isCount(score) || !isCount(totalTimeMs)) return null;
  return { date, score, totalTimeMs };
}

// Checks the stats reply.
export function parseDailyStats(value: unknown): DailyStats | null {
  if (!isRecord(value)) return null;
  const { played, streak, bestScore, bestTimeMs } = value;
  const byCategory = parseList(value.byCategory, parseTally);
  const byDifficulty = parseList(value.byDifficulty, parseTally);
  const history = parseList(value.history, parseDay);
  if (!isCount(played) || !isCount(streak)) return null;
  if (byCategory === null || byDifficulty === null || history === null) return null;
  return {
    played,
    streak,
    bestScore: isCount(bestScore) ? bestScore : null,
    bestTimeMs: isCount(bestTimeMs) ? bestTimeMs : null,
    byCategory,
    byDifficulty,
    history,
  };
}
