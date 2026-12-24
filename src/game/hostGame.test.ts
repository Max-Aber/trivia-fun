// hostGame.test.ts
// Checks the Game Master rules: scores, the 0 floor, undo, questions, winning and ending.

import { describe, expect, it } from "vitest";
import {
  computeScores,
  createHostGame,
  findWinner,
  hostGameReducer,
  type HostAction,
} from "./hostGame.ts";
import type { HostGameState, Question } from "../data/types.ts";

// A fresh two-player game to 3 points.
function newGame(): HostGameState {
  return createHostGame({
    players: ["Ana", "Ben"],
    targetPoints: 3,
    showOptionsOnTv: true,
    categories: ["general_knowledge"],
    difficulties: ["easy", "medium", "hard"],
  });
}

// Applies several actions in order.
function play(game: HostGameState, actions: HostAction[]): HostGameState {
  return actions.reduce(hostGameReducer, game);
}

const plusAna: HostAction = { type: "changeScore", playerName: "Ana", delta: 1 };
const minusAna: HostAction = { type: "changeScore", playerName: "Ana", delta: -1 };
const plusBen: HostAction = { type: "changeScore", playerName: "Ben", delta: 1 };
// A made-up question with the given ID.
function makeQuestion(id: string): Question {
  return {
    id,
    question: "?",
    answer: "a",
    acceptedAnswers: [],
    wrongOptions: ["b", "c", "d"],
    category: "Science",
    difficulty: "easy",
    funFact: "",
  };
}

const question: HostAction = {
  type: "showQuestion",
  question: makeQuestion("question-1"),
  options: ["a", "b"],
};

describe("hostGameReducer", () => {
  it("shows the choices on the TV only after Show choices, and hides them for the next question", () => {
    const setup = { ...newGame(), showOptionsOnTv: false };
    const asked = play(setup, [question]);
    expect(asked.areChoicesOnTv).toBe(false);
    const shown = play(asked, [{ type: "showChoices" }]);
    expect(shown.areChoicesOnTv).toBe(true);
    expect(play(shown, [question]).areChoicesOnTv).toBe(false);
  });

  it("ignores an unknown action instead of losing the game", () => {
    const game = play(newGame(), [question]);
    const unknown = { type: "somethingNew" } as unknown as HostAction;
    expect(hostGameReducer(game, unknown)).toBe(game);
  });

  it("shows the choices straight away when the host chose always show", () => {
    expect(play(newGame(), [question]).areChoicesOnTv).toBe(true);
  });

  it("adds and subtracts points", () => {
    const game = play(newGame(), [plusAna, plusAna, minusAna, plusBen]);
    expect(computeScores(game)).toEqual([
      { name: "Ana", score: 1 },
      { name: "Ben", score: 1 },
    ]);
  });

  it("never goes below 0 and does not record the ignored −1", () => {
    const game = play(newGame(), [plusBen, minusAna]);
    expect(game.scoreChanges).toEqual([{ playerName: "Ben", delta: 1 }]);
    // Undo after the ignored −1 takes back Ben's real point.
    const undone = hostGameReducer(game, { type: "undo" });
    expect(computeScores(undone)).toEqual([
      { name: "Ana", score: 0 },
      { name: "Ben", score: 0 },
    ]);
  });

  it("undoes the last change, and does nothing with no history", () => {
    const game = play(newGame(), [plusAna, plusBen, { type: "undo" }]);
    expect(computeScores(game)).toEqual([
      { name: "Ana", score: 1 },
      { name: "Ben", score: 0 },
    ]);
    expect(hostGameReducer(newGame(), { type: "undo" }).scoreChanges).toEqual([]);
  });

  it("ignores points for unknown players", () => {
    const game = hostGameReducer(newGame(), { type: "changeScore", playerName: "Zed", delta: 1 });
    expect(game.scoreChanges).toEqual([]);
  });

  it("shows a question unrevealed, reveals it, and skipping replaces it", () => {
    const shown = play(newGame(), [question, { type: "reveal" }]);
    expect(shown.isRevealed).toBe(true);
    expect(shown.currentQuestion?.id).toBe("question-1");
    const skipped = hostGameReducer(shown, {
      type: "showQuestion",
      question: makeQuestion("question-2"),
      options: ["c", "d"],
    });
    expect(skipped.currentQuestion?.id).toBe("question-2");
    expect(skipped.currentOptions).toEqual(["c", "d"]);
    expect(skipped.isRevealed).toBe(false);
    expect(skipped.questionsAsked).toBe(2);
  });

  it("ends the game when a player reaches the target", () => {
    const game = play(newGame(), [plusAna, plusAna]);
    expect(game.hasEnded).toBe(false);
    expect(findWinner(game)).toBeNull();
    const won = hostGameReducer(game, plusAna);
    expect(won.hasEnded).toBe(true);
    expect(findWinner(won)).toBe("Ana");
  });

  it("can be ended early with no winner", () => {
    const game = play(newGame(), [plusBen, { type: "endGame" }]);
    expect(game.hasEnded).toBe(true);
    expect(findWinner(game)).toBeNull();
  });

  it("ignores every action after the end", () => {
    const ended = play(newGame(), [question, { type: "endGame" }]);
    const after = play(ended, [plusAna, { type: "undo" }, { type: "reveal" }, question]);
    expect(after).toBe(ended);
  });
});
