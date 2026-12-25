// validate.ts
// Checks data that comes from outside the code: questions from The Trivia API, player names,
// target points and typed answers. Bad data is rejected, so a strange reply can never break
// the app. Saved data is checked in validateSaved.ts; TV messages in src/sync/tvMessages.ts.

import { findCategory } from "./categories.ts";
import { normalise } from "../game/answerCheck.ts";
import type { Difficulty, Question } from "./types.ts";

// --- Limits. Change these to change what the app accepts. ---
// Longest question, answer or fun fact allowed in the data files.
export const MAX_QUESTION_TEXT_LENGTH = 500;
// Player (or team) names.
export const MAX_PLAYER_NAME_LENGTH = 24;
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 12;
// Game Master target points.
export const MIN_TARGET_POINTS = 1;
export const MAX_TARGET_POINTS = 100;
// More questions than any real Game Master game asks; shared by saved games and TV messages.
export const MAX_QUESTIONS_ASKED = 100000;
// Typed answers are cut to this length before checking.
export const MAX_TYPED_ANSWER_LENGTH = 100;
// Wrong options per question (plus the answer makes 4 choices).
export const WRONG_OPTION_COUNT = 3;

export const DIFFICULTIES: readonly Difficulty[] = ["easy", "medium", "hard"];
// Longest category name accepted.
export const MAX_CATEGORY_NAME_LENGTH = 50;
// API IDs are 24 letters and digits; this leaves a little room without allowing anything odd.
const QUESTION_ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;
// Control characters (tabs, newlines, invisible codes) are removed from names.
const CONTROL_CHARACTERS = /\p{Cc}/gu;

// True when the value is a plain object whose fields can be read.
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// True when the value is an array of strings.
export function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

// True when the value is a string that is not blank and not longer than the limit.
export function isFilledText(value: unknown, maxLength: number): value is string {
  return typeof value === "string" && value.trim() !== "" && value.length <= maxLength;
}

// True when the value is a whole number between min and max (inclusive).
export function isWholeNumberBetween(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;
}

// The normalised text, or for symbol-only answers like "@" (which normalise to nothing)
// the trimmed original, so "#" and "%" are not mistaken for the same answer.
export function comparableText(text: string): string {
  const normalised = normalise(text);
  return normalised === "" ? text.trim() : normalised;
}

// True when the value looks like a question ID.
export function isQuestionId(value: unknown): value is string {
  return typeof value === "string" && QUESTION_ID_PATTERN.test(value);
}

// True when there are exactly 3 wrong options, all different from each other and the answer.
function isWrongOptionList(value: unknown, answer: string): value is string[] {
  if (!isStringArray(value) || value.length !== WRONG_OPTION_COUNT) {
    return false;
  }
  if (!value.every((option) => isFilledText(option, MAX_QUESTION_TEXT_LENGTH))) {
    return false;
  }
  return new Set([answer, ...value]).size === WRONG_OPTION_COUNT + 1;
}

// Checks one question in the app's own shape. Returns a clean copy, or null if anything is wrong.
export function parseQuestion(value: unknown): Question | null {
  if (!isRecord(value)) {
    return null;
  }
  const { id, question, answer, acceptedAnswers, wrongOptions, category, funFact } = value;
  const difficulty = DIFFICULTIES.find((known) => known === value.difficulty);
  if (
    !isQuestionId(id) ||
    !isFilledText(question, MAX_QUESTION_TEXT_LENGTH) ||
    !isFilledText(answer, MAX_QUESTION_TEXT_LENGTH) ||
    !isStringArray(acceptedAnswers) ||
    !isWrongOptionList(wrongOptions, answer) ||
    !isFilledText(category, MAX_CATEGORY_NAME_LENGTH) ||
    difficulty === undefined ||
    typeof funFact !== "string" ||
    funFact.length > MAX_QUESTION_TEXT_LENGTH
  ) {
    return null;
  }
  return { id, question, answer, acceptedAnswers, wrongOptions, category, difficulty, funFact };
}

// Converts one question as The Trivia API sends it into the app's shape, or null.
function parseApiQuestion(value: unknown): Question | null {
  if (!isRecord(value) || !isRecord(value.question)) {
    return null;
  }
  const explanation = typeof value.explanation === "string" ? value.explanation : "";
  return parseQuestion({
    id: value.id,
    question: value.question.text,
    answer: value.correctAnswer,
    acceptedAnswers: [],
    wrongOptions: value.incorrectAnswers,
    category: findCategory(String(value.category))?.name,
    difficulty: value.difficulty,
    // A missing or very long explanation just means no fun fact.
    funFact: explanation.length <= MAX_QUESTION_TEXT_LENGTH ? explanation : "",
  });
}

// Checks a reply from the API. Bad questions are left out; returns null if the reply as a
// whole is not what we expect.
export function parseApiQuestions(value: unknown): Question[] | null {
  if (!Array.isArray(value)) {
    return null;
  }
  const questions: Question[] = [];
  for (const item of value) {
    const question = parseApiQuestion(item);
    if (question !== null) {
      questions.push(question);
    }
  }
  return value.length > 0 && questions.length === 0 ? null : questions;
}

// Account nicknames: plain letters only, so nobody can fake another name with look-alike symbols.
export const MAX_NICKNAME_LENGTH = 20;
const MIN_NICKNAME_LENGTH = 3;
const NICKNAME_PATTERN = /^[A-Za-z0-9 _.-]+$/;

// Cleans an account nickname and checks it (supabase/schema.sql enforces the same rules).
export function checkNickname(rawName: string): PlayerNameCheck {
  const name = rawName.trim();
  if (name.length < MIN_NICKNAME_LENGTH || name.length > MAX_NICKNAME_LENGTH) {
    return {
      isValid: false,
      message: `Use ${MIN_NICKNAME_LENGTH} to ${MAX_NICKNAME_LENGTH} characters.`,
    };
  }
  if (!NICKNAME_PATTERN.test(name)) {
    return { isValid: false, message: "Use letters, numbers, spaces, dots, - or _ only." };
  }
  return { isValid: true, name };
}

// The result of checking a player name: the cleaned name, or a message to show the host.
type PlayerNameCheck = { isValid: true; name: string } | { isValid: false; message: string };

// Cleans a typed player name and checks it is allowed next to the existing names.
export function checkPlayerName(rawName: string, existingNames: string[]): PlayerNameCheck {
  const name = rawName.replace(CONTROL_CHARACTERS, "").trim();
  if (name === "") {
    return { isValid: false, message: "Please type a name." };
  }
  if (name.length > MAX_PLAYER_NAME_LENGTH) {
    return {
      isValid: false,
      message: `Names can be at most ${MAX_PLAYER_NAME_LENGTH} characters.`,
    };
  }
  const lowerName = name.toLowerCase();
  if (existingNames.some((existing) => existing.toLowerCase() === lowerName)) {
    return { isValid: false, message: `There is already a player called ${name}.` };
  }
  return { isValid: true, name };
}

// Turns the host's typed target into a whole number from 1 to 100, or null if it isn't one.
export function parseTargetPoints(rawValue: string): number | null {
  if (!/^\d+$/.test(rawValue.trim())) {
    return null;
  }
  const points = Number(rawValue.trim());
  return isWholeNumberBetween(points, MIN_TARGET_POINTS, MAX_TARGET_POINTS) ? points : null;
}

// Cuts a typed answer to the maximum length before it is checked.
export function cleanTypedAnswer(rawAnswer: string): string {
  return rawAnswer.slice(0, MAX_TYPED_ANSWER_LENGTH);
}
