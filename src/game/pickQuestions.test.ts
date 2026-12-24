import { describe, expect, it } from "vitest";
import type { Difficulty, Question } from "../data/types.ts";
import { pickQuestions, worksWithoutChoices } from "./pickQuestions.ts";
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
  function pick(count: number, playedIds: string[]) {
    return pickQuestions({
      questions: QUESTIONS,
      count,
      playedIds: new Set(playedIds),
      random: createSeededRandom("t"),
    });
  }

  it("skips seen questions", () => {
    const result = pick(4, ["sci-0001", "geo-0002"]);
    expect(ids(result.questions)).toEqual(["geo-0001", "sci-0002", "sci-0003", "sci-0004"]);
    expect(result.hasRepeats).toBe(false);
  });

  it("fills the gap with seen questions and says so", () => {
    const result = pick(3, ["sci-0001", "sci-0002", "sci-0003", "sci-0004"]);
    expect(result.questions).toHaveLength(3);
    expect(ids(result.questions)).toEqual(expect.arrayContaining(["geo-0001", "geo-0002"]));
    expect(result.hasRepeats).toBe(true);
  });

  it("returns what there is when too few questions were found", () => {
    expect(pick(10, []).questions).toHaveLength(QUESTIONS.length);
  });
});

describe("worksWithoutChoices", () => {
  it("rejects questions that need the choices in front of you", () => {
    const needsThem = ["Which of these is a fruit?", "Which of the following is not a planet?"];
    for (const text of needsThem) {
      const question = { ...makeQuestion("x", "Science", "easy"), question: text };
      expect(worksWithoutChoices(question)).toBe(false);
    }
    expect(worksWithoutChoices(makeQuestion("sci-0001", "Science", "easy"))).toBe(true);
  });
});
