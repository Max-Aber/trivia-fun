// soloGame.test.ts
// Checks the one-player game reducer: a full game, time-ups, "I was right" and the summary.

import { describe, expect, it } from "vitest";
import type { Question, ShownQuestion } from "../data/types.ts";
import {
  soloGameReducer,
  startSoloGame,
  summariseSoloGame,
  type SoloAction,
  type SoloGameState,
  type SoloSettings,
} from "./soloGame.ts";

function makeShown(id: string, answer: string): ShownQuestion {
  const question: Question = {
    id,
    question: `Question ${id}?`,
    answer,
    acceptedAnswers: [],
    wrongOptions: ["Wrong A", "Wrong B", "Wrong C"],
    category: "Science",
    difficulty: "easy",
    funFact: "A fun fact.",
  };
  return { question, options: [answer, "Wrong A", "Wrong B", "Wrong C"] };
}

const QUESTIONS = [
  makeShown("sci-001", "Jupiter"),
  makeShown("sci-002", "Oxygen"),
  makeShown("sci-003", "Mercury"),
];
const CHOICE: SoloSettings = { secondsPerQuestion: 20, answerType: "choice" };
const TYPED: SoloSettings = { secondsPerQuestion: null, answerType: "typed" };

function play(state: SoloGameState, actions: SoloAction[]): SoloGameState {
  let current = state;
  for (const action of actions) {
    current = soloGameReducer(current, action);
  }
  return current;
}

describe("soloGameReducer", () => {
  it("plays a full game start to finish", () => {
    const end = play(startSoloGame(QUESTIONS, CHOICE, 0), [
      { type: "answer", givenAnswer: "Jupiter", now: 1000 },
      { type: "next", now: 5000 },
      { type: "answer", givenAnswer: "Wrong A", now: 7000 },
      { type: "next", now: 9000 },
      { type: "answer", givenAnswer: "Mercury", now: 12000 },
      { type: "next", now: 13000 },
    ]);
    expect(end.phase).toBe("finished");
    expect(end.answers.map((answer) => answer.isCorrect)).toEqual([true, false, true]);
    expect(end.answers.map((answer) => answer.timeMs)).toEqual([1000, 2000, 3000]);
  });

  it("counts time-up as wrong with no given answer", () => {
    const state = play(startSoloGame(QUESTIONS, CHOICE, 0), [{ type: "timeUp", now: 20000 }]);
    expect(state.phase).toBe("revealed");
    expect(state.answers[0]).toMatchObject({ isCorrect: false, givenAnswer: null });
  });

  it("flips a wrong typed answer with I was right", () => {
    const state = play(startSoloGame(QUESTIONS, TYPED, 0), [
      { type: "answer", givenAnswer: "Saturn", now: 100 },
      { type: "markRight" },
    ]);
    expect(state.answers[0]).toMatchObject({ isCorrect: true, wasMarkedRight: true });
  });

  it("ignores I was right for choice answers, time-ups and after moving on", () => {
    const choice = play(startSoloGame(QUESTIONS, CHOICE, 0), [
      { type: "answer", givenAnswer: "Wrong A", now: 100 },
      { type: "markRight" },
    ]);
    expect(choice.answers[0]?.isCorrect).toBe(false);
    const timeUp = play(startSoloGame(QUESTIONS, TYPED, 0), [
      { type: "timeUp", now: 100 },
      { type: "markRight" },
    ]);
    expect(timeUp.answers[0]?.isCorrect).toBe(false);
    const afterNext = play(startSoloGame(QUESTIONS, TYPED, 0), [
      { type: "answer", givenAnswer: "Saturn", now: 100 },
      { type: "next", now: 200 },
      { type: "markRight" },
    ]);
    expect(afterNext.answers[0]?.isCorrect).toBe(false);
  });

  it("ignores answering twice and actions in the wrong phase", () => {
    const start = startSoloGame(QUESTIONS, CHOICE, 0);
    expect(soloGameReducer(start, { type: "next", now: 10 })).toBe(start);
    const answered = soloGameReducer(start, { type: "answer", givenAnswer: "Jupiter", now: 10 });
    expect(soloGameReducer(answered, { type: "answer", givenAnswer: "x", now: 20 })).toBe(answered);
    expect(soloGameReducer(answered, { type: "timeUp", now: 20 })).toBe(answered);
  });

  it("accepts a typed answer with a small typo", () => {
    const state = play(startSoloGame(QUESTIONS, TYPED, 0), [
      { type: "answer", givenAnswer: "jupitr", now: 100 },
    ]);
    expect(state.answers[0]?.isCorrect).toBe(true);
  });
});

describe("summariseSoloGame", () => {
  it("adds up score, time, best streak and missed questions", () => {
    const end = play(startSoloGame(QUESTIONS, CHOICE, 0), [
      { type: "answer", givenAnswer: "Wrong A", now: 1500 },
      { type: "next", now: 9000 },
      { type: "answer", givenAnswer: "Oxygen", now: 10000 },
      { type: "next", now: 20000 },
      { type: "answer", givenAnswer: "Mercury", now: 22000 },
      { type: "next", now: 23000 },
    ]);
    expect(summariseSoloGame(end)).toEqual({
      score: 2,
      total: 3,
      totalTimeMs: 4500,
      bestStreak: 2,
      results: [false, true, true],
      missed: [QUESTIONS[0]],
    });
  });
});
