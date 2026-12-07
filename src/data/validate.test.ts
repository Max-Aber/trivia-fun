// validate.test.ts
// Tests for the question, player name, target points and typed answer checks.

import { describe, expect, it } from "vitest";
import {
  checkPlayerName,
  cleanTypedAnswer,
  findQuestionProblems,
  parseQuestionFile,
  parseTargetPoints,
} from "./validate.ts";

const goodQuestion = {
  id: "gen-0001",
  question: "What is the official currency of Japan?",
  answer: "Yen",
  acceptedAnswers: ["Japanese yen", "JPY"],
  wrongOptions: ["Won", "Yuan", "Baht"],
  category: "General Knowledge",
  difficulty: "easy",
  funFact: "Japan's 1-yen coin weighs exactly 1 gram.",
};

describe("findQuestionProblems", () => {
  it("accepts a correct player question", () => {
    expect(findQuestionProblems(goodQuestion, false)).toEqual([]);
  });

  it("accepts a correct master question with sources", () => {
    const master = { ...goodQuestion, sources: ["https://example.org"], timeSensitive: false };
    expect(findQuestionProblems(master, true)).toEqual([]);
  });

  it("rejects editor-only fields in player files", () => {
    const problems = findQuestionProblems({ ...goodQuestion, sources: [] }, false);
    expect(problems.join()).toContain("unexpected field");
  });

  it("rejects things that are not objects", () => {
    expect(findQuestionProblems("hello", false)).not.toEqual([]);
    expect(findQuestionProblems(null, false)).not.toEqual([]);
  });

  it("rejects wrong types, bad IDs, wrong categories and huge text", () => {
    const badQuestions = [
      { ...goodQuestion, answer: 42 },
      { ...goodQuestion, id: "xyz-0001" },
      { ...goodQuestion, category: "Science" },
      { ...goodQuestion, difficulty: "impossible" },
      { ...goodQuestion, question: "x".repeat(600) },
      { ...goodQuestion, funFact: "   " },
      { ...goodQuestion, wrongOptions: ["Won", "Yuan"] },
      { ...goodQuestion, wrongOptions: ["Won", "Yuan", "yen!"] },
      { ...goodQuestion, wrongOptions: ["Won", "Yuan", "JPY"] },
    ];
    for (const question of badQuestions) {
      expect(findQuestionProblems(question, false)).not.toEqual([]);
    }
  });
});

describe("symbol answers", () => {
  it("does not treat different symbols as equal", () => {
    const symbols = {
      ...goodQuestion,
      answer: "@",
      acceptedAnswers: [],
      wrongOptions: ["#", "&", "%"],
    };
    expect(findQuestionProblems(symbols, false)).toEqual([]);
  });
});

describe("parseQuestionFile", () => {
  it("returns the questions of a valid file", () => {
    expect(parseQuestionFile([goodQuestion], "gen")).toEqual([goodQuestion]);
  });

  it("rejects the whole file if anything is wrong", () => {
    expect(parseQuestionFile({ questions: [] }, "gen")).toBeNull();
    expect(parseQuestionFile([goodQuestion, { id: "gen-0002" }], "gen")).toBeNull();
    expect(parseQuestionFile([goodQuestion], "sci")).toBeNull();
  });
});

describe("checkPlayerName", () => {
  it("trims and accepts a normal name", () => {
    expect(checkPlayerName("  Team Rocket ", [])).toEqual({ isValid: true, name: "Team Rocket" });
  });

  it("rejects empty, too long and duplicate names", () => {
    expect(checkPlayerName("   ", []).isValid).toBe(false);
    expect(checkPlayerName("x".repeat(25), []).isValid).toBe(false);
    expect(checkPlayerName("ana", ["Ana"]).isValid).toBe(false);
  });

  it("strips control characters", () => {
    expect(checkPlayerName("Bo\u0000b\n", [])).toEqual({ isValid: true, name: "Bob" });
  });

  it("keeps <script> as plain text instead of rejecting or running it", () => {
    expect(checkPlayerName("<script>", [])).toEqual({ isValid: true, name: "<script>" });
  });
});

describe("parseTargetPoints", () => {
  it("accepts whole numbers from 1 to 100", () => {
    expect(parseTargetPoints("1")).toBe(1);
    expect(parseTargetPoints(" 100 ")).toBe(100);
  });

  it("rejects everything else", () => {
    for (const raw of ["0", "101", "2.5", "-3", "", "ten", "1e2"]) {
      expect(parseTargetPoints(raw)).toBeNull();
    }
  });
});

describe("cleanTypedAnswer", () => {
  it("cuts answers to 100 characters", () => {
    expect(cleanTypedAnswer("a".repeat(500))).toHaveLength(100);
    expect(cleanTypedAnswer("Paris")).toBe("Paris");
  });
});
