// tvMessages.ts
// The messages the host window and the TV window send each other, and the checks on them.
// buildTvView decides what the TV may see: the answer and fun fact are left out until Reveal.
// parseTvMessage checks every received message; anything unexpected is dropped. No browser APIs.

import type { Difficulty, HostGameState, PlayerScore, Question } from "../data/types.ts";
import {
  DIFFICULTIES,
  MAX_PLAYER_NAME_LENGTH,
  MAX_PLAYERS,
  MAX_QUESTION_TEXT_LENGTH,
  isRecord,
  isWholeNumberBetween,
} from "../data/validate.ts";

// Limits for TV messages. Anything outside them is treated as a broken or fake message.
const MAX_TV_TEXT_LENGTH = MAX_QUESTION_TEXT_LENGTH; // question, answer, fun fact, each option
const MAX_CATEGORY_NAME_LENGTH = 50;
const MAX_TV_OPTIONS = 4;
const MAX_SCORE = 1000;
const MAX_QUESTION_NUMBER = 100000;

// Which screen the TV shows: a question, or the final standings.
export type TvPhase = "question" | "finished";

// The parts of a question the TV may always show.
export interface TvQuestion {
  text: string;
  category: string;
  difficulty: Difficulty;
}

// The parts of a question the TV may show only after the host clicks Reveal.
export interface TvReveal {
  answer: string;
  funFact: string;
}

// Everything the TV window displays.
export interface TvView {
  phase: TvPhase;
  questionNumber: number;
  question: TvQuestion | null;
  options: string[];
  // Present only after Reveal; the key does not exist before.
  reveal?: TvReveal;
  scores: PlayerScore[];
  winnerName: string | null;
}

// A message on the TV channel: the host's current view (null = host gone), or the TV asking for it.
export type TvMessage = { type: "tvState"; view: TvView | null } | { type: "tvHello" };

// Builds what the TV may show from the host's game. Scores come in player order; this sorts them.
export function buildTvView(
  game: HostGameState,
  question: Question | null,
  scores: readonly PlayerScore[],
): TvView {
  // Copy before sorting; sort is stable so tied players keep their order.
  const sortedScores = scores.map((entry) => ({ name: entry.name, score: entry.score }));
  sortedScores.sort((first, second) => second.score - first.score);

  const view: TvView = {
    phase: game.hasEnded ? "finished" : "question",
    questionNumber: game.questionsAsked,
    question: null,
    options: [],
    scores: sortedScores,
    winnerName: findWinnerName(game, sortedScores),
  };
  if (question !== null) {
    view.question = {
      text: question.question,
      category: question.category,
      difficulty: question.difficulty,
    };
    if (game.showOptionsOnTv) {
      view.options = [...game.currentOptions];
    }
    // Only add the answer once revealed, so it is never sent to the TV early.
    if (game.isRevealed) {
      view.reveal = { answer: question.answer, funFact: question.funFact };
    }
  }
  return view;
}

// The first (highest) player who reached the target, but only once the game has ended.
function findWinnerName(game: HostGameState, sortedScores: readonly PlayerScore[]): string | null {
  if (!game.hasEnded) {
    return null;
  }
  for (const entry of sortedScores) {
    if (entry.score >= game.targetPoints) {
      return entry.name;
    }
  }
  return null;
}

// Checks any received value. Returns the message, or null if anything about it is wrong.
export function parseTvMessage(value: unknown): TvMessage | null {
  if (!isRecord(value)) {
    return null;
  }
  if (value.type === "tvHello" && hasOnlyKeys(value, ["type"], [])) {
    return { type: "tvHello" };
  }
  if (value.type === "tvState" && hasOnlyKeys(value, ["type", "view"], [])) {
    if (value.view === null) {
      return { type: "tvState", view: null };
    }
    if (isTvView(value.view)) {
      return { type: "tvState", view: value.view };
    }
  }
  return null;
}

// True when the object has every required key, and no keys besides the required and optional ones.
function hasOnlyKeys(
  record: Record<string, unknown>,
  requiredKeys: readonly string[],
  optionalKeys: readonly string[],
): boolean {
  for (const key of requiredKeys) {
    if (!(key in record)) {
      return false;
    }
  }
  for (const key of Object.keys(record)) {
    if (!requiredKeys.includes(key) && !optionalKeys.includes(key)) {
      return false;
    }
  }
  return true;
}

// True when the value is a string no longer than the limit.
function isTextUpTo(value: unknown, maxLength: number): value is string {
  return typeof value === "string" && value.length <= maxLength;
}

// True when the value is a complete, well-formed TV view.
function isTvView(value: unknown): value is TvView {
  if (!isRecord(value)) {
    return false;
  }
  const requiredKeys = ["phase", "questionNumber", "question", "options", "scores", "winnerName"];
  if (!hasOnlyKeys(value, requiredKeys, ["reveal"])) {
    return false;
  }
  const isPhaseValid = value.phase === "question" || value.phase === "finished";
  const isWinnerValid =
    value.winnerName === null || isTextUpTo(value.winnerName, MAX_PLAYER_NAME_LENGTH);
  return (
    isPhaseValid &&
    isWholeNumberBetween(value.questionNumber, 0, MAX_QUESTION_NUMBER) &&
    (value.question === null || isTvQuestion(value.question)) &&
    isOptionList(value.options) &&
    (!("reveal" in value) || isTvReveal(value.reveal)) &&
    isScoreList(value.scores) &&
    isWinnerValid
  );
}

// True when the value is a well-formed question for the TV.
function isTvQuestion(value: unknown): value is TvQuestion {
  if (!isRecord(value) || !hasOnlyKeys(value, ["text", "category", "difficulty"], [])) {
    return false;
  }
  return (
    isTextUpTo(value.text, MAX_TV_TEXT_LENGTH) &&
    isTextUpTo(value.category, MAX_CATEGORY_NAME_LENGTH) &&
    DIFFICULTIES.some((difficulty) => difficulty === value.difficulty)
  );
}

// True when the value is a well-formed answer and fun fact.
function isTvReveal(value: unknown): value is TvReveal {
  if (!isRecord(value) || !hasOnlyKeys(value, ["answer", "funFact"], [])) {
    return false;
  }
  return (
    isTextUpTo(value.answer, MAX_TV_TEXT_LENGTH) && isTextUpTo(value.funFact, MAX_TV_TEXT_LENGTH)
  );
}

// True when the value is a list of at most 4 option texts.
function isOptionList(value: unknown): value is string[] {
  if (!Array.isArray(value) || value.length > MAX_TV_OPTIONS) {
    return false;
  }
  return value.every((option) => isTextUpTo(option, MAX_TV_TEXT_LENGTH));
}

// True when the value is a list of at most 12 players, each with a name and a whole-number score.
function isScoreList(value: unknown): value is PlayerScore[] {
  if (!Array.isArray(value) || value.length > MAX_PLAYERS) {
    return false;
  }
  for (const entry of value) {
    if (!isRecord(entry) || !hasOnlyKeys(entry, ["name", "score"], [])) {
      return false;
    }
    const isNameValid = isTextUpTo(entry.name, MAX_PLAYER_NAME_LENGTH);
    if (!isNameValid || !isWholeNumberBetween(entry.score, 0, MAX_SCORE)) {
      return false;
    }
  }
  return true;
}
