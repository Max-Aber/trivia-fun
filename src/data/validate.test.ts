// validate.test.ts
// Tests for the API question, player name, nickname, target points and typed answer checks.

import { describe, expect, it } from "vitest";
import {
  checkNickname,
  checkPlayerName,
  cleanTypedAnswer,
  parseApiQuestions,
  parseTargetPoints,
} from "./validate.ts";

const apiQuestion = {
  id: "622a1c377cc59eab6f95055f",
  category: "science",
  difficulty: "easy",
  question: { text: "What is dialectology the study of?" },
  correctAnswer: "Dialects",
  incorrectAnswers: ["X-Rays", "Drugs", "Clouds"],
  explanation: "Dialectology studies regional forms of a language.",
  tags: ["category:science"],
};

describe("parseApiQuestions", () => {
  it("converts an API question into the app's shape", () => {
    expect(parseApiQuestions([apiQuestion])).toEqual([
      {
        id: apiQuestion.id,
        question: "What is dialectology the study of?",
        answer: "Dialects",
        acceptedAnswers: [],
        wrongOptions: ["X-Rays", "Drugs", "Clouds"],
        category: "Science",
        difficulty: "easy",
        funFact: "Dialectology studies regional forms of a language.",
      },
    ]);
  });

  it("uses no fun fact when the explanation is missing or too long", () => {
    for (const explanation of [undefined, "x".repeat(600)]) {
      expect(parseApiQuestions([{ ...apiQuestion, explanation }])?.[0]?.funFact).toBe("");
    }
  });

  it("leaves out bad questions and keeps the good ones", () => {
    const bad = [
      { ...apiQuestion, id: "<b>" },
      { ...apiQuestion, category: "unknown" },
      { ...apiQuestion, difficulty: "extreme" },
      { ...apiQuestion, question: "not an object" },
      { ...apiQuestion, correctAnswer: "x".repeat(600) },
      { ...apiQuestion, incorrectAnswers: ["A", "B"] },
      { ...apiQuestion, incorrectAnswers: ["A", "B", "Dialects"] },
    ];
    expect(parseApiQuestions([...bad, apiQuestion])).toHaveLength(1);
  });

  it("rejects a reply that is not what we expect", () => {
    expect(parseApiQuestions({ message: "oops" })).toBeNull();
    expect(parseApiQuestions([{ nonsense: true }])).toBeNull();
    expect(parseApiQuestions([])).toEqual([]);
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

describe("checkNickname", () => {
  it("trims and accepts a plain nickname", () => {
    expect(checkNickname("  Quiz_Fan 9 ")).toEqual({ isValid: true, name: "Quiz_Fan 9" });
  });

  it("rejects names that are too short, too long or use look-alike symbols", () => {
    for (const name of ["ab", "a".repeat(21), "аdmin", "tab\there", "x\u200byz", "<b>hi</b>"]) {
      expect(checkNickname(name).isValid).toBe(false);
    }
  });
});
