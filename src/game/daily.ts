// daily.ts
// The Daily Challenge: the same 10 questions, in the same order, for everyone on a given date.
// Also the app's one date helper (toDateKey), the day streak and the text players share.
// Same date + same question data = same result on every device, because the random numbers
// come from a seed made from the date, never from Math.random.

import type { Difficulty, Question } from "../data/types.ts";
import {
  createSeededRandom,
  shuffle,
  showQuestion,
  type RandomNumber,
  type ShownQuestion,
} from "./random.ts";
import { countScore, formatDuration } from "./stats.ts";

// Daily rules. Changing any of these changes every player's daily questions.
const DAILY_MIX: Record<Difficulty, number> = { easy: 4, medium: 4, hard: 2 }; // 10 in total
export const DAILY_SECONDS_PER_QUESTION = 20;
const DAILY_SEED_PREFIX = "trivia-fun-daily-";

// The local date as "YYYY-MM-DD". The one place the app turns a date into text.
export function toDateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

// The 10 questions for a date, with their options already in the order to show.
export function pickDailyQuestions(
  allQuestions: readonly Question[],
  dateKey: string,
): ShownQuestion[] {
  // Sorting by ID first means the order of the question files never changes the result.
  // A plain comparison (not localeCompare) so the browser's language can't change the order.
  const sorted = [...allQuestions].sort((first, second) => (first.id < second.id ? -1 : 1));
  const random = createSeededRandom(DAILY_SEED_PREFIX + dateKey);
  const usedCategories = new Set<string>();
  const chosen: Question[] = [];
  for (const difficulty of ["easy", "medium", "hard"] as const) {
    const pool = sorted.filter((question) => question.difficulty === difficulty);
    chosen.push(...pickSpread(pool, DAILY_MIX[difficulty], usedCategories, random));
  }
  return shuffle(chosen, random).map((question) => showQuestion(question, random));
}

// Picks `count` random questions, avoiding categories already used where possible.
function pickSpread(
  pool: readonly Question[],
  count: number,
  usedCategories: Set<string>,
  random: RandomNumber,
): Question[] {
  const shuffled = shuffle(pool, random);
  const picked: Question[] = [];
  for (const question of shuffled) {
    if (picked.length < count && !usedCategories.has(question.category)) {
      picked.push(question);
      usedCategories.add(question.category);
    }
  }
  // Too few categories left: allow repeats rather than a shorter game.
  for (const question of shuffled) {
    if (picked.length < count && !picked.includes(question)) {
      picked.push(question);
    }
  }
  return picked;
}

// How long until the next local midnight, when a new daily challenge starts.
export function millisecondsUntilNextDay(now: Date): number {
  const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return nextMidnight.getTime() - now.getTime();
}

// How many days in a row the daily was completed, ending today
// (or yesterday, so the streak still shows before today's game is played).
export function countDailyStreak(completedDateKeys: readonly string[], todayKey: string): number {
  const completed = new Set(completedDateKeys);
  let day = dateFromKey(todayKey);
  if (!completed.has(todayKey)) {
    day = previousDay(day);
  }
  let streak = 0;
  while (completed.has(toDateKey(day))) {
    streak++;
    day = previousDay(day);
  }
  return streak;
}

// Turns "YYYY-MM-DD" back into a local date (noon, so clock changes never shift the day).
function dateFromKey(dateKey: string): Date {
  const [year = 0, month = 1, day = 1] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day, 12);
}

// The same time on the day before.
function previousDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1, 12);
}

// The text a player copies to share their daily result, e.g.
// "Trivia Fun daily 2026-12-07: 8/10 in 1:42" then one 🟩 (right) or 🟥 (wrong) per question.
export function formatDailyShareText(
  dateKey: string,
  answers: readonly boolean[],
  totalTimeMs: number,
): string {
  const squares = answers.map((isCorrect) => (isCorrect ? "🟩" : "🟥")).join("");
  const score = countScore(answers);
  const time = formatDuration(totalTimeMs);
  return `Trivia Fun daily ${dateKey}: ${score}/${answers.length} in ${time}\n${squares}`;
}
