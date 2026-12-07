// validate.ts
// Checks data that comes from outside the code: question files,
// player names, target points and typed answers. Bad data is rejected, so a tampered file
// can never break the app. Also used by scripts/build-questions.ts.
// Saved data is checked in validateSaved.ts; TV messages in src/sync/tvMessages.ts.

import { findCategory, findCategoryByName } from "./categories.ts";
import { normalise } from "../game/answerCheck.ts";
import type { CategoryPrefix, Difficulty, Question } from "./types.ts";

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
const PLAYER_FIELDS = ["id", "question", "answer", "acceptedAnswers", "wrongOptions"];
const QUESTION_FIELDS = [...PLAYER_FIELDS, "category", "difficulty", "funFact"];
const MASTER_FIELDS = [...QUESTION_FIELDS, "sources", "timeSensitive"];
const QUESTION_ID_PATTERN = /^([a-z]{2,3})-\d{4}$/;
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
function isFilledText(value: unknown, maxLength: number): value is string {
  return typeof value === "string" && value.trim() !== "" && value.length <= maxLength;
}

// True when the value is a whole number between min and max (inclusive).
export function isWholeNumberBetween(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;
}

// Lists every problem with one question. An empty list means the question is fine.
// isMaster: true for data/questions/ files (with sources), false for the slim player files.
export function findQuestionProblems(value: unknown, isMaster: boolean): string[] {
  if (!isRecord(value)) {
    return ["is not an object"];
  }
  const problems: string[] = [];
  const expectedFields = isMaster ? MASTER_FIELDS : QUESTION_FIELDS;
  for (const field of expectedFields) {
    if (!(field in value)) problems.push(`is missing the field "${field}"`);
  }
  for (const field of Object.keys(value)) {
    if (!expectedFields.includes(field)) problems.push(`has an unexpected field "${field}"`);
  }
  problems.push(...findIdProblems(value.id, value.category));
  for (const field of ["question", "answer", "funFact"]) {
    if (!isFilledText(value[field], MAX_QUESTION_TEXT_LENGTH)) {
      problems.push(`"${field}" must be text, not empty, under ${MAX_QUESTION_TEXT_LENGTH} chars`);
    }
  }
  if (!DIFFICULTIES.some((difficulty) => difficulty === value.difficulty)) {
    problems.push(`"difficulty" must be easy, medium or hard`);
  }
  problems.push(...findOptionProblems(value.answer, value.acceptedAnswers, value.wrongOptions));
  if (isMaster && !isStringArray(value.sources)) problems.push(`"sources" must be a list of text`);
  if (isMaster && typeof value.timeSensitive !== "boolean") {
    problems.push(`"timeSensitive" must be true or false`);
  }
  return problems;
}

// Checks the ID format and that the category name belongs to the ID's prefix.
function findIdProblems(id: unknown, categoryName: unknown): string[] {
  const match = typeof id === "string" ? QUESTION_ID_PATTERN.exec(id) : null;
  const prefix = match?.[1];
  if (prefix === undefined || findCategory(prefix) === undefined) {
    return [`"id" must look like gen-0001 with a known category prefix`];
  }
  if (findCategoryByName(String(categoryName))?.prefix !== prefix) {
    return [`"category" must be "${findCategory(prefix)?.name}" for prefix "${prefix}"`];
  }
  return [];
}

// Checks the accepted answers and the wrong options, including that no wrong option is
// secretly the right answer.
function findOptionProblems(answer: unknown, accepted: unknown, wrong: unknown): string[] {
  if (!isStringArray(accepted) || !accepted.every((text) => isFilledText(text, 500))) {
    return [`"acceptedAnswers" must be a list of non-empty text`];
  }
  if (!isStringArray(wrong) || wrong.length !== WRONG_OPTION_COUNT) {
    return [`"wrongOptions" must be a list of exactly ${WRONG_OPTION_COUNT} texts`];
  }
  if (!wrong.every((text) => isFilledText(text, MAX_QUESTION_TEXT_LENGTH))) {
    return [`"wrongOptions" must not contain empty text`];
  }
  const rightAnswers = new Set([String(answer), ...accepted].map(comparableText));
  const clashes = wrong.filter((option) => rightAnswers.has(comparableText(option)));
  return clashes.map((option) => `wrong option "${option}" is the same as a right answer`);
}

// The normalised text, or for symbol-only answers like "@" (which normalise to nothing)
// the trimmed original, so "#" and "%" are not mistaken for the same answer.
function comparableText(text: string): string {
  const normalised = normalise(text);
  return normalised === "" ? text.trim() : normalised;
}

// Checks a downloaded category file. Returns its questions, or null if anything is wrong.
export function parseQuestionFile(value: unknown, prefix: CategoryPrefix): Question[] | null {
  if (!Array.isArray(value)) {
    return null;
  }
  const questions: Question[] = [];
  for (const item of value) {
    if (findQuestionProblems(item, false).length > 0 || !isRecord(item)) {
      return null;
    }
    if (!String(item.id).startsWith(`${prefix}-`)) {
      return null;
    }
    // Safe: findQuestionProblems has just confirmed every field and type.
    questions.push(item as unknown as Question);
  }
  return questions;
}

// The result of checking a player name: the cleaned name, or a message to show the host.
export type PlayerNameCheck = { isValid: true; name: string } | { isValid: false; message: string };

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
// True when the value looks like a question ID (gen-0001).
export function isQuestionId(value: unknown): value is string {
  return typeof value === "string" && QUESTION_ID_PATTERN.test(value);
}
