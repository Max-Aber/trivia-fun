// loadQuestions.ts
// Gets the questions for Individual and Game Master from The Trivia API. This is the only file
// in the app that calls fetch.
// Failures become a QuestionLoadError, which screens catch and show as a friendly message.

import type { CategoryId, Difficulty, Question } from "./types.ts";
import { parseApiQuestions } from "./validate.ts";

// --- The Trivia API (free, no key). ---
const API_URL = "https://the-trivia-api.com/v2/questions";
// The most one request may ask for.
const API_BATCH_SIZE = 50;
// Requests per game at most; the API allows 20 every 5 seconds.
const API_MAX_REQUESTS = 3;
const API_TIMEOUT_MS = 10000;
const TOO_MANY_REQUESTS = 429;

// Thrown when questions cannot be downloaded or fail the checks.
export class QuestionLoadError extends Error {}

// One request: up to 50 random questions matching the filters.
async function fetchApiBatch(
  categories: readonly CategoryId[],
  difficulties: readonly Difficulty[],
): Promise<Question[]> {
  const query = new URLSearchParams({
    limit: String(API_BATCH_SIZE),
    categories: categories.join(","),
    difficulties: difficulties.join(","),
    types: "text_choice",
  });
  const response = await fetch(`${API_URL}?${query.toString()}`, {
    signal: AbortSignal.timeout(API_TIMEOUT_MS),
  });
  if (response.status === TOO_MANY_REQUESTS) {
    throw new QuestionLoadError("The question service is busy. Wait a few seconds and try again.");
  }
  if (!response.ok) {
    throw new QuestionLoadError("The question service is not answering. Try again soon.");
  }
  const questions = parseApiQuestions(await response.json());
  if (questions === null) {
    throw new QuestionLoadError("The question service sent something unexpected.");
  }
  return questions;
}

// Collects random questions until isEnough says stop (for example: enough unseen ones),
// there are no more, or the request limit is reached.
export async function loadApiQuestions(
  categories: readonly CategoryId[],
  difficulties: readonly Difficulty[],
  isEnough: (questions: readonly Question[]) => boolean,
): Promise<Question[]> {
  const collected = new Map<string, Question>();
  for (let request = 0; request < API_MAX_REQUESTS; request++) {
    let batch: Question[];
    try {
      batch = await fetchApiBatch(categories, difficulties);
    } catch (error) {
      // A later request failing is fine: play with what we already have.
      if (collected.size > 0) {
        break;
      }
      throw error;
    }
    for (const question of batch) {
      collected.set(question.id, question);
    }
    const isEverything = batch.length < API_BATCH_SIZE;
    if (isEverything || isEnough([...collected.values()])) {
      break;
    }
  }
  return [...collected.values()];
}

// The message to show the player when loading failed, whatever the error was.
export function describeLoadError(error: unknown): string {
  if (error instanceof QuestionLoadError) {
    return error.message;
  }
  return "Could not load the questions. Check your connection.";
}
