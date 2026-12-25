// random.ts
// Shuffling, and putting a question's four options in a random order. The random source is
// passed in, so tests can fix it.

import type { Question, ShownQuestion } from "../data/types.ts";

// A function that returns a number from 0 (included) up to 1 (not included), like Math.random.
export type RandomNumber = () => number;

// Returns a shuffled copy of the list (Fisher–Yates); the original list is left alone.
export function shuffle<T>(items: readonly T[], random: RandomNumber): T[] {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(random() * (index + 1));
    const current = shuffled[index] as T;
    shuffled[index] = shuffled[swapIndex] as T;
    shuffled[swapIndex] = current;
  }
  return shuffled;
}

// Prepares a question for the screen: the answer and the 3 wrong options, in a random order.
export function showQuestion(question: Question, random: RandomNumber): ShownQuestion {
  return { question, options: shuffle([question.answer, ...question.wrongOptions], random) };
}
