// pickQuestions.ts
// Chooses the questions for an Individual game, skipping ones already played on this device.
// When too few unplayed questions are left, it starts fresh and tells the caller which
// categories' history to forget, so the screen can show a friendly note.

import type { Difficulty, Question } from "../data/types.ts";
import { shuffle, type RandomNumber } from "./random.ts";

// What the game wants: questions from the chosen categories, plus the other choices.
export interface PickRequest {
  questions: readonly Question[];
  difficulties: readonly Difficulty[];
  count: number;
  playedIds: ReadonlySet<string>;
  random: RandomNumber;
}

// The chosen questions, plus what the caller must tell the player and remove from history.
export interface PickResult {
  questions: Question[];
  // Display names of categories whose history was forgotten (empty if none).
  resetCategoryNames: string[];
  // Played IDs the caller must remove from saved history.
  idsToForget: string[];
  // How many questions match the filters at all (fewer than count means the game is shorter).
  matchingCount: number;
}

// Picks up to `count` random questions of the chosen difficulties, unplayed ones first.
export function pickQuestions(request: PickRequest): PickResult {
  const matching = request.questions.filter((question) =>
    request.difficulties.includes(question.difficulty),
  );
  const neededCount = Math.min(request.count, matching.length);
  const unplayed = matching.filter((question) => !request.playedIds.has(question.id));

  if (unplayed.length >= neededCount) {
    return {
      questions: shuffle(unplayed, request.random).slice(0, neededCount),
      resetCategoryNames: [],
      idsToForget: [],
      matchingCount: matching.length,
    };
  }

  // Not enough new questions: forget the history of the chosen categories and use them all.
  const idsToForget: string[] = [];
  const resetCategoryNames = new Set<string>();
  for (const question of request.questions) {
    if (request.playedIds.has(question.id)) {
      idsToForget.push(question.id);
      resetCategoryNames.add(question.category);
    }
  }
  return {
    questions: shuffle(matching, request.random).slice(0, neededCount),
    resetCategoryNames: [...resetCategoryNames],
    idsToForget,
    matchingCount: matching.length,
  };
}
