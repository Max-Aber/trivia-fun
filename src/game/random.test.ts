import { describe, expect, it } from "vitest";
import type { Question } from "../data/types.ts";
import { createSeededRandom, showQuestion, shuffle } from "./random.ts";

describe("createSeededRandom", () => {
  it("gives the same numbers for the same seed", () => {
    const first = createSeededRandom("hello");
    const second = createSeededRandom("hello");
    for (let index = 0; index < 20; index++) {
      expect(first()).toBe(second());
    }
  });
  it("gives different numbers for different seeds", () => {
    expect(createSeededRandom("a")()).not.toBe(createSeededRandom("b")());
  });
  it("stays between 0 and 1", () => {
    const random = createSeededRandom("range");
    for (let index = 0; index < 1000; index++) {
      const value = random();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });
});

describe("shuffle", () => {
  it("returns a new array with the same items", () => {
    const items = [1, 2, 3, 4, 5, 6, 7, 8];
    const shuffled = shuffle(items, createSeededRandom("x"));
    expect(shuffled).not.toBe(items);
    expect([...shuffled].sort((a, b) => a - b)).toEqual(items);
    expect(items).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });
});

describe("showQuestion", () => {
  it("shows the answer and the 3 wrong options", () => {
    const question: Question = {
      id: "gen-0001",
      question: "Q?",
      answer: "A",
      acceptedAnswers: [],
      wrongOptions: ["B", "C", "D"],
      category: "General Knowledge",
      difficulty: "easy",
      funFact: "",
    };
    const shown = showQuestion(question, createSeededRandom("q"));
    expect(shown.question).toBe(question);
    expect([...shown.options].sort()).toEqual(["A", "B", "C", "D"]);
  });
});
