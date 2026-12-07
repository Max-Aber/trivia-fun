// loadQuestions.ts
// Downloads the question files a game needs, checks them, and keeps them in memory.
// This is the only file that calls fetch. A missing, corrupted or tampered file causes a
// QuestionLoadError, which screens catch and show as a friendly message.

import { CATEGORY_PREFIXES } from "./categories.ts";
import type { CategoryPrefix, Question } from "./types.ts";
import { parseQuestionFile } from "./validate.ts";

// Thrown when questions cannot be downloaded or fail the checks.
export class QuestionLoadError extends Error {}

// Files already downloaded (or downloading), so each one is fetched at most once.
const cache = new Map<CategoryPrefix, Promise<Question[]>>();

// Downloads and checks one category file.
async function fetchCategory(prefix: CategoryPrefix): Promise<Question[]> {
  const response = await fetch(`${import.meta.env.BASE_URL}questions/${prefix}.json`);
  if (!response.ok) {
    throw new QuestionLoadError(`Could not download the ${prefix} questions.`);
  }
  const questions = parseQuestionFile(await response.json(), prefix);
  if (questions === null) {
    throw new QuestionLoadError(`The ${prefix} question file is damaged.`);
  }
  return questions;
}

// Returns the questions of one category, downloading it only the first time.
function loadCategory(prefix: CategoryPrefix): Promise<Question[]> {
  const cached = cache.get(prefix);
  if (cached) {
    return cached;
  }
  const loading = fetchCategory(prefix).catch((error: unknown) => {
    // Forget the failure so a later try can download it again.
    cache.delete(prefix);
    if (error instanceof QuestionLoadError) {
      throw error;
    }
    throw new QuestionLoadError("Could not load the questions. Check your connection.");
  });
  cache.set(prefix, loading);
  return loading;
}

// Returns every question in the given categories (all files are downloaded in parallel).
export async function loadQuestions(prefixes: readonly CategoryPrefix[]): Promise<Question[]> {
  const perCategory = await Promise.all(prefixes.map(loadCategory));
  return perCategory.flat();
}

// The message to show the player when loading failed, whatever the error was.
export function describeLoadError(error: unknown): string {
  if (error instanceof QuestionLoadError) {
    return error.message;
  }
  return "Could not load the questions. Check your connection.";
}

// Returns every question in every category (used by "Everything" and the Daily Challenge).
export function loadAllQuestions(): Promise<Question[]> {
  return loadQuestions(CATEGORY_PREFIXES);
}
