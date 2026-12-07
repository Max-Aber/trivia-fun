import { describe, expect, it } from "vitest";
import type { Difficulty, Question } from "../data/types.ts";
import { pickQuestions } from "./pickQuestions.ts";
import { createSeededRandom } from "./random.ts";

function makeQuestion(id: string, category: string, difficulty: Difficulty): Question {
  return {
    id,
    question: `Question ${id}?`,
    answer: "A",
    acceptedAnswers: [],
    wrongOptions: ["B", "C", "D"],
    category,
    difficulty,
    funFact: "",
  };
}

const QUESTIONS: Question[] = [
  makeQuestion("sci-0001", "Science", "easy"),
  makeQuestion("sci-0002", "Science", "easy"),
  makeQuestion("sci-0003", "Science", "medium"),
  makeQuestion("sci-0004", "Science", "hard"),
  makeQuestion("geo-0001", "Geography", "easy"),
  makeQuestion("geo-0002", "Geography", "medium"),
];

function ids(questions: readonly Question[]): string[] {
  return questions.map((question) => question.id).sort();
}

describe("pickQuestions", () => {
  it("only picks the chosen difficulties", () => {
    const result = pickQuestions({
      questions: QUESTIONS,
      difficulties: ["easy"],
      count: 3,
      playedIds: new Set(),
      random: createSeededRandom("t"),
    });
    expect(ids(result.questions)).toEqual(["geo-0001", "sci-0001", "sci-0002"]);
    expect(result.matchingCount).toBe(3);
    expect(result.resetCategoryNames).toEqual([]);
  });

  it("skips played questions", () => {
    const result = pickQuestions({
      questions: QUESTIONS,
      difficulties: ["easy", "medium"],
      count: 3,
      playedIds: new Set(["sci-0001", "geo-0002"]),
      random: createSeededRandom("t"),
    });
    expect(ids(result.questions)).toEqual(["geo-0001", "sci-0002", "sci-0003"]);
    expect(result.idsToForget).toEqual([]);
  });

  it("starts fresh when too few unplayed questions remain", () => {
    const result = pickQuestions({
      questions: QUESTIONS,
      difficulties: ["easy"],
      count: 3,
      playedIds: new Set(["sci-0001", "sci-0004", "his-0001"]),
      random: createSeededRandom("t"),
    });
    expect(ids(result.questions)).toEqual(["geo-0001", "sci-0001", "sci-0002"]);
    expect(result.resetCategoryNames).toEqual(["Science"]);
    expect(result.idsToForget.sort()).toEqual(["sci-0001", "sci-0004"]);
  });

  it("caps the count when too few questions match", () => {
    const result = pickQuestions({
      questions: QUESTIONS,
      difficulties: ["hard"],
      count: 10,
      playedIds: new Set(),
      random: createSeededRandom("t"),
    });
    expect(ids(result.questions)).toEqual(["sci-0004"]);
    expect(result.matchingCount).toBe(1);
  });
});
