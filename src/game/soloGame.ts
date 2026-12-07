// soloGame.ts
// The rules of a one-player game, written as a reducer: (state, action) => new state.
// Used by the Individual screen and the Daily Challenge. It never touches storage or the clock:
// the screen passes the current time (now, in milliseconds) inside each action.

import type { AnswerType, ShownQuestion } from "../data/types.ts";
import { checkTypedAnswer } from "./answerCheck.ts";
import { countScore, findBestStreak } from "./stats.ts";

// The choices that change how a game plays.
export interface SoloSettings {
  // null means no timer.
  secondsPerQuestion: number | null;
  answerType: AnswerType;
}

// What happened on one question.
export interface AnswerRecord {
  questionId: string;
  isCorrect: boolean;
  // null when time ran out before an answer.
  givenAnswer: string | null;
  // Time from the question appearing to the answer (or time up).
  timeMs: number;
  wasMarkedRight: boolean;
}

// Where the game is: asking a question, showing its result, or over.
export type SoloPhase = "question" | "revealed" | "finished";

// Everything about a game in progress.
export interface SoloGameState {
  settings: SoloSettings;
  questions: ShownQuestion[];
  currentIndex: number;
  phase: SoloPhase;
  answers: AnswerRecord[];
  questionStartedAt: number;
}

// Everything the player can do during a game.
export type SoloAction =
  // The player picked an option or submitted typed text.
  | { type: "answer"; givenAnswer: string; now: number }
  // The timer ran out; counts as wrong.
  | { type: "timeUp"; now: number }
  // "I was right": flips the last typed wrong answer to correct (honour system).
  | { type: "markRight" }
  // Go to the next question, or finish after the last one.
  | { type: "next"; now: number };

// The numbers shown on the summary screen.
export interface SoloSummary {
  score: number;
  total: number;
  totalTimeMs: number;
  bestStreak: number;
  results: boolean[];
  missed: ShownQuestion[];
}

// A fresh game showing the first question.
export function startSoloGame(
  questions: ShownQuestion[],
  settings: SoloSettings,
  now: number,
): SoloGameState {
  return {
    settings,
    questions,
    currentIndex: 0,
    phase: questions.length === 0 ? "finished" : "question",
    answers: [],
    questionStartedAt: now,
  };
}

// True when the given text counts as correct for the question on screen.
function isAnswerCorrect(settings: SoloSettings, shown: ShownQuestion, givenAnswer: string) {
  if (settings.answerType === "typed") {
    return checkTypedAnswer(givenAnswer, shown.question);
  }
  return givenAnswer === shown.question.answer;
}

// Records an answer (or a time-up when givenAnswer is null) and shows the result.
function recordAnswer(
  state: SoloGameState,
  givenAnswer: string | null,
  now: number,
): SoloGameState {
  const shown = state.questions[state.currentIndex];
  // Answering twice, or after the reveal, is ignored.
  if (state.phase !== "question" || shown === undefined) {
    return state;
  }
  const record: AnswerRecord = {
    questionId: shown.question.id,
    isCorrect: givenAnswer !== null && isAnswerCorrect(state.settings, shown, givenAnswer),
    givenAnswer,
    timeMs: Math.max(0, now - state.questionStartedAt),
    wasMarkedRight: false,
  };
  return { ...state, phase: "revealed", answers: [...state.answers, record] };
}

// Flips the last answer to correct, only for a wrong typed answer still on screen.
function markLastAnswerRight(state: SoloGameState): SoloGameState {
  const last = state.answers.at(-1);
  const canFlip =
    state.phase === "revealed" &&
    state.settings.answerType === "typed" &&
    last !== undefined &&
    !last.isCorrect &&
    last.givenAnswer !== null;
  if (!canFlip) {
    return state;
  }
  const flipped = { ...last, isCorrect: true, wasMarkedRight: true };
  return { ...state, answers: [...state.answers.slice(0, -1), flipped] };
}

// Moves on from a revealed result to the next question, or ends the game.
function goToNext(state: SoloGameState, now: number): SoloGameState {
  if (state.phase !== "revealed") {
    return state;
  }
  const nextIndex = state.currentIndex + 1;
  if (nextIndex >= state.questions.length) {
    return { ...state, phase: "finished" };
  }
  return { ...state, currentIndex: nextIndex, phase: "question", questionStartedAt: now };
}

// Applies one action to the game and returns the new game.
export function soloGameReducer(state: SoloGameState, action: SoloAction): SoloGameState {
  switch (action.type) {
    case "answer":
      return recordAnswer(state, action.givenAnswer, action.now);
    case "timeUp":
      return recordAnswer(state, null, action.now);
    case "markRight":
      return markLastAnswerRight(state);
    case "next":
      return goToNext(state, action.now);
  }
}

// Works out the score, time, streak and missed questions of a game.
export function summariseSoloGame(state: SoloGameState): SoloSummary {
  const results: boolean[] = [];
  const missed: ShownQuestion[] = [];
  let totalTimeMs = 0;
  // Answers are recorded in question order, so answer N belongs to question N.
  state.answers.forEach((answer, index) => {
    results.push(answer.isCorrect);
    totalTimeMs += answer.timeMs;
    const shown = state.questions[index];
    if (!answer.isCorrect && shown !== undefined) {
      missed.push(shown);
    }
  });
  return {
    score: countScore(results),
    total: state.questions.length,
    totalTimeMs,
    bestStreak: findBestStreak(results),
    results,
    missed,
  };
}
