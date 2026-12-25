import { describe, expect, it } from "vitest";
import type { Question } from "../data/types.ts";
import { showQuestion, shuffle } from "./random.ts";

describe("shuffle", () => {
  it("returns a new array with the same items", () => {
    const items = [1, 2, 3, 4, 5, 6, 7, 8];
    const shuffled = shuffle(items, () => 0.3);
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
    const shown = showQuestion(question, () => 0.3);
    expect(shown.question).toBe(question);
    expect([...shown.options].sort()).toEqual(["A", "B", "C", "D"]);
  });
});
