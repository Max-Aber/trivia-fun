// validateSaved.ts
// Reads data saved on the device (settings, history, personal bests, the Game Master game).
// Anything missing, corrupt or edited by hand is dropped or replaced by a safe default.
// Used only by src/storage/storage.ts. Questions and typed input are checked in validate.ts.

import { findCategory } from "./categories.ts";
import {
  DIFFICULTIES,
  MAX_PLAYERS,
  MAX_QUESTIONS_ASKED,
  MIN_PLAYERS,
  MAX_QUESTION_TEXT_LENGTH,
  MAX_TARGET_POINTS,
  MIN_TARGET_POINTS,
  WRONG_OPTION_COUNT,
  checkPlayerName,
  isQuestionId,
  isRecord,
  isStringArray,
  isWholeNumberBetween,
  parseQuestion,
} from "./validate.ts";
import type {
  CategoryId,
  DailyResult,
  Difficulty,
  HostGameState,
  PersonalBests,
  ScoreChange,
  Settings,
  ThemeName,
} from "./types.ts";

// --- Limits on how much history is kept on the device. ---
export const MAX_PLAYED_IDS = 10000;
export const MAX_DAILY_HISTORY_DAYS = 400;
// Largest number of answers a saved daily result may list.
const MAX_DAILY_ANSWERS = 50;

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// Every valid theme name, in the order Settings shows them.
export const THEME_NAMES: readonly ThemeName[] = [
  "charcoal-gold",
  "paper-light",
  "ember-warm",
  "neon-night",
  "pastel-dream",
  "high-contrast",
];

// The settings used when nothing valid is saved.
export const DEFAULT_SETTINGS: Settings = { theme: "charcoal-gold", isSoundOn: false };
// Reads saved settings, using the default for any missing or invalid part.
export function parseSettings(value: unknown): Settings {
  if (!isRecord(value)) {
    return DEFAULT_SETTINGS;
  }
  const theme = THEME_NAMES.find((name) => name === value.theme) ?? DEFAULT_SETTINGS.theme;
  const isSoundOn = typeof value.isSoundOn === "boolean" ? value.isSoundOn : false;
  return { theme, isSoundOn };
}
// Reads the saved list of played question IDs, keeping only valid IDs and only the newest ones.
export function parsePlayedIds(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter(isQuestionId).slice(-MAX_PLAYED_IDS);
}

// Reads saved personal bests, dropping any entry that isn't a sensible result.
export function parsePersonalBests(value: unknown): PersonalBests {
  const bests: PersonalBests = {};
  if (!isRecord(value)) {
    return bests;
  }
  for (const [key, best] of Object.entries(value)) {
    const isValidKey = /^(choice|typed)-\d{1,3}$/.test(key);
    if (isValidKey && isRecord(best) && isWholeNumberBetween(best.score, 0, 999)) {
      if (isWholeNumberBetween(best.totalTimeMs, 0, Number.MAX_SAFE_INTEGER)) {
        bests[key] = { score: best.score, totalTimeMs: best.totalTimeMs };
      }
    }
  }
  return bests;
}

// Reads the saved Daily Challenge history, keeping only valid days and only the newest ones.
export function parseDailyHistory(value: unknown): DailyResult[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const results: DailyResult[] = [];
  for (const item of value) {
    if (isRecord(item) && typeof item.dateKey === "string" && DATE_KEY_PATTERN.test(item.dateKey)) {
      const answers = item.answers;
      const hasValidAnswers =
        Array.isArray(answers) &&
        answers.length <= MAX_DAILY_ANSWERS &&
        answers.every((a) => a === true || a === false);
      if (hasValidAnswers && isWholeNumberBetween(item.score, 0, answers.length)) {
        if (isWholeNumberBetween(item.totalTimeMs, 0, Number.MAX_SAFE_INTEGER)) {
          results.push({
            dateKey: item.dateKey,
            score: item.score,
            totalTimeMs: item.totalTimeMs,
            answers,
          });
        }
      }
    }
  }
  return results.slice(-MAX_DAILY_HISTORY_DAYS);
}

// Reads a saved Game Master game. Returns null if any part of it is missing or invalid.
export function parseHostGame(value: unknown): HostGameState | null {
  if (!isRecord(value) || !isStringArray(value.players) || !isStringArray(value.currentOptions)) {
    return null;
  }
  const players = value.players;
  const hasValidPlayers =
    players.length >= MIN_PLAYERS &&
    players.length <= MAX_PLAYERS &&
    players.every((name, index) => checkPlayerName(name, players.slice(0, index)).isValid);
  const categories = Array.isArray(value.categories) ? value.categories : [];
  const difficulties = Array.isArray(value.difficulties) ? value.difficulties : [];
  const currentQuestion = parseQuestion(value.currentQuestion);
  const isValid =
    hasValidPlayers &&
    isWholeNumberBetween(value.targetPoints, MIN_TARGET_POINTS, MAX_TARGET_POINTS) &&
    typeof value.showOptionsOnTv === "boolean" &&
    categories.length > 0 &&
    difficulties.length > 0 &&
    categories.every((id) => findCategory(String(id)) !== undefined) &&
    difficulties.every((level) => DIFFICULTIES.some((known) => known === level)) &&
    (value.currentQuestion === null || currentQuestion !== null) &&
    value.currentOptions.length <= WRONG_OPTION_COUNT + 1 &&
    value.currentOptions.every((option) => option.length <= MAX_QUESTION_TEXT_LENGTH) &&
    typeof value.isRevealed === "boolean" &&
    (value.areChoicesOnTv === undefined || typeof value.areChoicesOnTv === "boolean") &&
    isWholeNumberBetween(value.questionsAsked, 0, MAX_QUESTIONS_ASKED) &&
    typeof value.hasEnded === "boolean";
  const targetPoints = isValid ? (value.targetPoints as number) : 0;
  const scoreChanges = parseScoreChanges(value.scoreChanges, players, targetPoints);
  if (!isValid || scoreChanges === null) {
    return null;
  }
  // Copy field by field so unexpected extra fields are dropped. Safe: all checked above.
  return {
    players,
    targetPoints: value.targetPoints as number,
    showOptionsOnTv: value.showOptionsOnTv as boolean,
    categories: categories as CategoryId[],
    difficulties: difficulties as Difficulty[],
    scoreChanges,
    currentQuestion,
    currentOptions: value.currentOptions,
    isRevealed: value.isRevealed as boolean,
    // Games saved before the Show choices button existed follow the setup choice.
    areChoicesOnTv: (value.areChoicesOnTv ?? value.showOptionsOnTv) as boolean,
    questionsAsked: value.questionsAsked as number,
    hasEnded: value.hasEnded as boolean,
  };
}

// Reads the list of +1/−1 changes. Every change must name an existing player, and replaying
// them must keep every score between 0 and the target, as a real game always does.
function parseScoreChanges(
  value: unknown,
  players: string[],
  targetPoints: number,
): ScoreChange[] | null {
  if (!Array.isArray(value)) {
    return null;
  }
  const changes: ScoreChange[] = [];
  const runningScores = new Map<string, number>();
  for (const item of value) {
    if (!isRecord(item) || typeof item.playerName !== "string") {
      return null;
    }
    const delta = item.delta;
    if (!players.includes(item.playerName) || (delta !== 1 && delta !== -1)) {
      return null;
    }
    const newScore = (runningScores.get(item.playerName) ?? 0) + delta;
    if (newScore < 0 || newScore > targetPoints) {
      return null;
    }
    runningScores.set(item.playerName, newScore);
    changes.push({ playerName: item.playerName, delta });
  }
  return changes;
}
