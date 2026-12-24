// localQuestions.ts
// The old hand-written questions in data/questions/: their 20 categories and file checks.
// TEMPORARY: only the Daily Challenge and scripts/build-questions.ts still use them. Delete
// this file when the Daily Challenge moves to the server.

import type { Question } from "./types.ts";
import {
  comparableText,
  DIFFICULTIES,
  isFilledText,
  isRecord,
  isStringArray,
  MAX_QUESTION_TEXT_LENGTH,
  WRONG_OPTION_COUNT,
} from "./validate.ts";

// The short code of a category, which is also its file name (gen.json, sci.json, …).
export type LocalCategoryPrefix =
  | "gen"
  | "sci"
  | "nat"
  | "bod"
  | "his"
  | "geo"
  | "mov"
  | "tv"
  | "mus"
  | "lit"
  | "art"
  | "spo"
  | "vid"
  | "tec"
  | "foo"
  | "lan"
  | "myt"
  | "pol"
  | "pop"
  | "mat";

// One question as stored in data/questions/, with the editor-only fields.
export interface MasterQuestion extends Question {
  sources: string[];
  timeSensitive: boolean;
}

// One line of public/questions/index.json: a category and how many questions it has.
export interface CategoryIndexEntry {
  prefix: LocalCategoryPrefix;
  name: string;
  counts: Record<Question["difficulty"], number>;
}

// Every old category, in the order of the files.
export const LOCAL_CATEGORIES: readonly {
  prefix: LocalCategoryPrefix;
  name: string;
  emoji: string;
}[] = [
  { prefix: "gen", name: "General Knowledge", emoji: "💡" },
  { prefix: "sci", name: "Science", emoji: "🔬" },
  { prefix: "nat", name: "Nature & Animals", emoji: "🦊" },
  { prefix: "bod", name: "Human Body & Health", emoji: "🫀" },
  { prefix: "his", name: "History", emoji: "🏛️" },
  { prefix: "geo", name: "Geography", emoji: "🌍" },
  { prefix: "mov", name: "Movies", emoji: "🎬" },
  { prefix: "tv", name: "TV Shows", emoji: "📺" },
  { prefix: "mus", name: "Music", emoji: "🎵" },
  { prefix: "lit", name: "Books & Literature", emoji: "📚" },
  { prefix: "art", name: "Art & Architecture", emoji: "🎨" },
  { prefix: "spo", name: "Sports", emoji: "⚽" },
  { prefix: "vid", name: "Video Games", emoji: "🎮" },
  { prefix: "tec", name: "Technology & Internet", emoji: "💻" },
  { prefix: "foo", name: "Food & Drink", emoji: "🍕" },
  { prefix: "lan", name: "Language & Words", emoji: "🔤" },
  { prefix: "myt", name: "Mythology & Religion", emoji: "⚡" },
  { prefix: "pol", name: "Politics & World Leaders", emoji: "🗳️" },
  { prefix: "pop", name: "Pop Culture & Celebrities", emoji: "⭐" },
  { prefix: "mat", name: "Math & Logic", emoji: "🧮" },
];

// Every old category prefix.
export const LOCAL_CATEGORY_PREFIXES: readonly LocalCategoryPrefix[] = LOCAL_CATEGORIES.map(
  (category) => category.prefix,
);

// Finds an old category by its prefix.
function findLocalCategory(prefix: string) {
  return LOCAL_CATEGORIES.find((category) => category.prefix === prefix);
}

// Finds an old category by its full name, for example "Science".
export function findLocalCategoryByName(name: string) {
  return LOCAL_CATEGORIES.find((category) => category.name === name);
}

const PLAYER_FIELDS = ["id", "question", "answer", "acceptedAnswers", "wrongOptions"];
const QUESTION_FIELDS = [...PLAYER_FIELDS, "category", "difficulty", "funFact"];
const MASTER_FIELDS = [...QUESTION_FIELDS, "sources", "timeSensitive"];
const LOCAL_ID_PATTERN = /^([a-z]{2,3})-\d{4}$/;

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
  const match = typeof id === "string" ? LOCAL_ID_PATTERN.exec(id) : null;
  const prefix = match?.[1];
  if (prefix === undefined || findLocalCategory(prefix) === undefined) {
    return [`"id" must look like gen-0001 with a known category prefix`];
  }
  if (findLocalCategoryByName(String(categoryName))?.prefix !== prefix) {
    return [`"category" must be "${findLocalCategory(prefix)?.name}" for prefix "${prefix}"`];
  }
  return [];
}

// Checks the accepted answers and the wrong options, including that no wrong option is
// secretly the right answer.
function findOptionProblems(answer: unknown, accepted: unknown, wrong: unknown): string[] {
  if (
    !isStringArray(accepted) ||
    !accepted.every((text) => isFilledText(text, MAX_QUESTION_TEXT_LENGTH))
  ) {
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

// Checks a downloaded category file. Returns its questions, or null if anything is wrong.
export function parseQuestionFile(value: unknown, prefix: LocalCategoryPrefix): Question[] | null {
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
