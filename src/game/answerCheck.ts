// answerCheck.ts
// Decides whether a typed answer counts as correct.
// normalise() is also used by the question build step to spot wrong options that equal the answer.

import type { Question } from "../data/types.ts";
import { cleanTypedAnswer } from "../data/validate.ts";

// Typo tolerance: answers this short must be exact; longer ones allow 1 or 2 edits.
const EXACT_ONLY_MAX_LENGTH = 3;
const ONE_EDIT_MAX_LENGTH = 7;

// Makes two answers comparable: lowercase, no accents, "&" as "and", no punctuation,
// single spaces, and no leading "the", "a" or "an".
export function normalise(text: string): string {
  const withoutAccents = text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  const withAnd = withoutAccents.replace(/&/g, " and ");
  const withoutPunctuation = withAnd.replace(/[^\p{L}\p{N}\s]/gu, "");
  const singleSpaced = withoutPunctuation.replace(/\s+/g, " ").trim();
  return singleSpaced.replace(/^(the|a|an) /, "");
}

// True when the typed input matches the answer or one of the accepted answers.
// Rules: empty input is wrong; input is cut to 100 characters; small typos are forgiven
// (see allowedEdits); numbers must match exactly; symbol-only answers ("@") must match exactly.
export function checkTypedAnswer(
  input: string,
  question: Pick<Question, "answer" | "acceptedAnswers">,
): boolean {
  const cleanInput = cleanTypedAnswer(input);
  if (cleanInput.trim() === "") {
    return false;
  }
  for (const expected of [question.answer, ...question.acceptedAnswers]) {
    if (matchesOneAnswer(cleanInput, expected)) {
      return true;
    }
  }
  return false;
}

// Compares the input with one expected answer.
function matchesOneAnswer(input: string, expected: string): boolean {
  const normalisedExpected = normalise(expected);
  // Answers made only of symbols normalise to "", so compare the raw text instead.
  if (normalisedExpected === "") {
    return input.trim() === expected.trim();
  }
  const normalisedInput = normalise(input);
  if (normalisedInput === "") {
    return false;
  }
  // "1945" must never accept "1946", however close the spelling is.
  if (digitsOf(normalisedInput) !== digitsOf(normalisedExpected)) {
    return false;
  }
  const distance = levenshteinDistance(normalisedInput, normalisedExpected);
  return distance <= allowedEdits(normalisedExpected.length);
}

// How many typos are forgiven for an answer of this length.
function allowedEdits(expectedLength: number): number {
  if (expectedLength <= EXACT_ONLY_MAX_LENGTH) {
    return 0;
  }
  if (expectedLength <= ONE_EDIT_MAX_LENGTH) {
    return 1;
  }
  return 2;
}

// All the digits in the text, in order ("ww2 in 1945" gives "21945").
function digitsOf(text: string): string {
  return text.replace(/\D/g, "");
}

// The fewest single-letter insertions, deletions or replacements that turn one text into the
// other (Levenshtein distance). Classic row-by-row version, keeping only the previous row.
function levenshteinDistance(first: string, second: string): number {
  let previousRow: number[] = [];
  for (let column = 0; column <= second.length; column++) {
    previousRow.push(column);
  }
  for (let row = 1; row <= first.length; row++) {
    const currentRow = [row];
    for (let column = 1; column <= second.length; column++) {
      const replacementCost = first[row - 1] === second[column - 1] ? 0 : 1;
      const deletion = (previousRow[column] ?? 0) + 1;
      const insertion = (currentRow[column - 1] ?? 0) + 1;
      const replacement = (previousRow[column - 1] ?? 0) + replacementCost;
      currentRow.push(Math.min(deletion, insertion, replacement));
    }
    previousRow = currentRow;
  }
  return previousRow[second.length] ?? 0;
}
