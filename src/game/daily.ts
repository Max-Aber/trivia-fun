// daily.ts
// Small Daily Challenge rules the browser needs: the app's one date helper (toDateKey), the time
// until tomorrow and the text players share. The quiz itself is made and scored by the server.

import { countScore, formatDuration } from "./stats.ts";

// How long each question allows (the database enforces the same number).
export const DAILY_SECONDS_PER_QUESTION = 20;

// The local date as "YYYY-MM-DD". The one place the app turns a date into text.
export function toDateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

// How long until the next local midnight, when a new daily challenge starts.
export function millisecondsUntilNextDay(now: Date): number {
  const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return nextMidnight.getTime() - now.getTime();
}

// The text a player copies to share their daily result, e.g.
// "Trivia-licious daily 2026-12-07: 8/10 in 1:42" then one 🟩 (right) or 🟥 (wrong) per question.
export function formatDailyShareText(
  dateKey: string,
  answers: readonly boolean[],
  totalTimeMs: number,
): string {
  const squares = answers.map((isCorrect) => (isCorrect ? "🟩" : "🟥")).join("");
  const score = countScore(answers);
  const time = formatDuration(totalTimeMs);
  return `Trivia-licious daily ${dateKey}: ${score}/${answers.length} in ${time}\n${squares}`;
}
