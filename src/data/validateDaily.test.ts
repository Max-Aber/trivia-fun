// validateDaily.test.ts
// Tests for the checks on Daily Challenge replies.

import { describe, expect, it } from "vitest";
import { parseDailyOutcome, parseDailyQuestion, parseLeaderboard } from "./validateDaily.ts";

const question = {
  position: 1,
  question: "Q?",
  category: "science",
  difficulty: "easy",
  choices: ["a", "b", "c", "d"],
  secondsLeft: 20,
};

describe("Daily replies", () => {
  it("accepts a well-formed question and rejects damaged ones", () => {
    expect(parseDailyQuestion(question)).toEqual(question);
    expect(parseDailyQuestion({ ...question, choices: ["a"] })).toBeNull();
    expect(parseDailyQuestion({ ...question, difficulty: "silly" })).toBeNull();
    expect(parseDailyQuestion(null)).toBeNull();
  });

  it("rejects a result or leaderboard with a bad item", () => {
    const result = { score: 1, totalTimeMs: 5, streak: 1, review: [{ question: "Q" }] };
    expect(parseDailyOutcome(result)).toBeNull();
    expect(parseLeaderboard([{ nickname: "A" }])).toBeNull();
    expect(parseLeaderboard([])).toEqual([]);
  });
});
