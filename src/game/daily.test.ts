import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LOCAL_CATEGORY_PREFIXES } from "../data/localQuestions.ts";
import type { Question } from "../data/types.ts";
import {
  countDailyStreak,
  formatDailyShareText,
  millisecondsUntilNextDay,
  pickDailyQuestions,
  toDateKey,
} from "./daily.ts";

// The real question data, written to public/questions/ by `npm run pretest`.
function loadRealQuestions(): Question[] {
  const questions: Question[] = [];
  for (const prefix of LOCAL_CATEGORY_PREFIXES) {
    const text = readFileSync(`public/questions/${prefix}.json`, "utf8");
    questions.push(...(JSON.parse(text) as Question[]));
  }
  return questions;
}

const ALL_QUESTIONS = loadRealQuestions();

function dailyIds(dateKey: string, questions: readonly Question[] = ALL_QUESTIONS): string[] {
  return pickDailyQuestions(questions, dateKey).map((shown) => shown.question.id);
}

describe("pickDailyQuestions", () => {
  it("gives identical questions and options for the same date", () => {
    expect(pickDailyQuestions(ALL_QUESTIONS, "2026-12-07")).toEqual(
      pickDailyQuestions(ALL_QUESTIONS, "2026-12-07"),
    );
  });

  it("ignores the order of the question files", () => {
    expect(dailyIds("2026-12-07", [...ALL_QUESTIONS].reverse())).toEqual(dailyIds("2026-12-07"));
  });

  it("gives different questions on different dates", () => {
    expect(dailyIds("2026-12-08")).not.toEqual(dailyIds("2026-12-07"));
  });

  it("has 4 easy, 4 medium and 2 hard questions, all different", () => {
    const shown = pickDailyQuestions(ALL_QUESTIONS, "2026-12-07");
    const counts = { easy: 0, medium: 0, hard: 0 };
    for (const { question } of shown) {
      counts[question.difficulty]++;
    }
    expect(counts).toEqual({ easy: 4, medium: 4, hard: 2 });
    expect(new Set(shown.map(({ question }) => question.id)).size).toBe(10);
  });

  it("uses 10 different categories when there are enough", () => {
    const shown = pickDailyQuestions(ALL_QUESTIONS, "2026-12-07");
    expect(new Set(shown.map(({ question }) => question.category)).size).toBe(10);
  });

  it("never changes for a fixed date (catches accidental algorithm changes)", () => {
    expect(dailyIds("2026-12-07")).toEqual(SNAPSHOT);
  });
});

// If this changes on purpose (new algorithm or new data), update it in the same commit.
const SNAPSHOT = [
  "vid-0034",
  "his-0083",
  "mov-0022",
  "tec-0018",
  "pop-0043",
  "tv-0059",
  "myt-0070",
  "mat-0090",
  "nat-0092",
  "pol-0052",
];

describe("toDateKey", () => {
  it("formats the local date with zero padding", () => {
    expect(toDateKey(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });
});

describe("millisecondsUntilNextDay", () => {
  it("counts down to local midnight", () => {
    expect(millisecondsUntilNextDay(new Date(2026, 11, 7, 23, 59, 0))).toBe(60_000);
  });
});

describe("countDailyStreak", () => {
  it("counts days in a row ending today", () => {
    expect(countDailyStreak(["2026-12-05", "2026-12-06", "2026-12-07"], "2026-12-07")).toBe(3);
  });
  it("counts up to yesterday when today is not played yet", () => {
    expect(countDailyStreak(["2026-12-05", "2026-12-06"], "2026-12-07")).toBe(2);
  });
  it("stops at a gap and crosses month ends", () => {
    expect(countDailyStreak(["2026-11-28", "2026-11-30", "2026-12-01"], "2026-12-01")).toBe(2);
    expect(countDailyStreak([], "2026-12-01")).toBe(0);
  });
});

describe("formatDailyShareText", () => {
  it("matches the exact share format", () => {
    const answers = [true, true, false, true, true, true, false, true, true, true];
    expect(formatDailyShareText("2026-12-07", answers, 102_000)).toBe(
      "Trivia-licious daily 2026-12-07: 8/10 in 1:42\n🟩🟩🟥🟩🟩🟩🟥🟩🟩🟩",
    );
  });
});
