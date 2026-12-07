import { describe, expect, it } from "vitest";
import {
  countScore,
  findBestStreak,
  formatCountdown,
  formatDuration,
  isNewPersonalBest,
  personalBestKey,
} from "./stats.ts";

describe("countScore", () => {
  it("counts correct answers", () => {
    expect(countScore([true, false, true, true])).toBe(3);
    expect(countScore([])).toBe(0);
  });
});

describe("findBestStreak", () => {
  it("finds the longest run, including one at the end", () => {
    expect(findBestStreak([true, true, false, true])).toBe(2);
    expect(findBestStreak([true, false, true, true, true])).toBe(3);
    expect(findBestStreak([false, false])).toBe(0);
  });
});

describe("formatCountdown", () => {
  it("shows hours, minutes and seconds with two digits each", () => {
    expect(formatCountdown(5 * 3600_000 + 12 * 60_000 + 9_000)).toBe("05:12:09");
    expect(formatCountdown(-5)).toBe("00:00:00");
  });
});

describe("formatDuration", () => {
  it("shows minutes and two-digit seconds", () => {
    expect(formatDuration(102_000)).toBe("1:42");
    expect(formatDuration(7_900)).toBe("0:07");
    expect(formatDuration(725_000)).toBe("12:05");
    expect(formatDuration(4_500_000)).toBe("75:00");
  });
});

describe("personalBestKey", () => {
  it("joins answer type and count", () => {
    expect(personalBestKey("choice", 10)).toBe("choice-10");
  });
});

describe("isNewPersonalBest", () => {
  const saved = { score: 7, totalTimeMs: 60_000 };
  it("is a new best when nothing is saved", () => {
    expect(isNewPersonalBest({ score: 0, totalTimeMs: 1 }, undefined)).toBe(true);
  });
  it("prefers the higher score", () => {
    expect(isNewPersonalBest({ score: 8, totalTimeMs: 99_000 }, saved)).toBe(true);
    expect(isNewPersonalBest({ score: 6, totalTimeMs: 1_000 }, saved)).toBe(false);
  });
  it("breaks a tie with the shorter time", () => {
    expect(isNewPersonalBest({ score: 7, totalTimeMs: 59_000 }, saved)).toBe(true);
    expect(isNewPersonalBest({ score: 7, totalTimeMs: 60_000 }, saved)).toBe(false);
  });
});
