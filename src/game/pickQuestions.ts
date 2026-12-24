// pickQuestions.ts
// Chooses the questions for a game from the ones downloaded, unseen ones first. If there are
// not enough unseen ones, seen ones fill the gap and the screen can say so.

import type { Question } from "../data/types.ts";
import { shuffle, type RandomNumber } from "./random.ts";

// Questions like "Which of these is a fruit?" cannot be answered without seeing the choices.
const NEEDS_CHOICES = /\b(of these|of the following|of the below|which is not)\b/i;

// True when the question still makes sense with a text box instead of choices.
export function worksWithoutChoices(question: Question): boolean {
  return !NEEDS_CHOICES.test(question.question);
}

// What the game wants: the questions to choose from, how many, and which were already seen.
interface PickRequest {
  questions: readonly Question[];
  count: number;
  playedIds: ReadonlySet<string>;
  random: RandomNumber;
}

// The chosen questions, and whether any of them have been seen before.
interface PickResult {
  questions: Question[];
  hasRepeats: boolean;
}

// Picks up to `count` random questions, unseen ones first.
export function pickQuestions(request: PickRequest): PickResult {
  const unseen = request.questions.filter((question) => !request.playedIds.has(question.id));
  const seen = request.questions.filter((question) => request.playedIds.has(question.id));
  const ordered = [...shuffle(unseen, request.random), ...shuffle(seen, request.random)];
  const questions = ordered.slice(0, request.count);
  return { questions, hasRepeats: questions.length > unseen.length };
}
