// random.ts
// Random numbers that can be repeated from a seed, shuffling, and shuffling a question's options.
// The Daily Challenge uses a seed (the date) so every device gets the same questions and order.

import type { Question } from "../data/types.ts";

// A function that returns a number from 0 (included) up to 1 (not included), like Math.random.
export type RandomNumber = () => number;

// A question ready to show: the question plus its 4 options in the order they appear.
export interface ShownQuestion {
  question: Question;
  options: string[];
}

// Turns any text into the same sequence of random numbers every time.
// The text is hashed with cyrb53 (public domain, by bryc: github.com/bryc/code, jshash),
// and the hash seeds mulberry32 (public domain, by Tommy Ettinger), a small fast generator.
export function createSeededRandom(seed: string): RandomNumber {
  let state = cyrb53(seed);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

// cyrb53 string hash; only the low 32 bits are kept because mulberry32 takes a 32-bit seed.
function cyrb53(text: string): number {
  let hashOne = 0xdeadbeef;
  let hashTwo = 0x41c6ce57;
  for (let index = 0; index < text.length; index++) {
    const code = text.charCodeAt(index);
    hashOne = Math.imul(hashOne ^ code, 2654435761);
    hashTwo = Math.imul(hashTwo ^ code, 1597334677);
  }
  hashOne = Math.imul(hashOne ^ (hashOne >>> 16), 2246822507);
  hashOne ^= Math.imul(hashTwo ^ (hashTwo >>> 13), 3266489909);
  hashTwo = Math.imul(hashTwo ^ (hashTwo >>> 16), 2246822507);
  hashTwo ^= Math.imul(hashOne ^ (hashOne >>> 13), 3266489909);
  return (hashOne ^ hashTwo) >>> 0;
}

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
