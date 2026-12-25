// storage.ts
// Saves and reads everything the app remembers on this device. The ONLY file that touches
// localStorage. Every read is checked (src/data/validateSaved.ts) and every access is wrapped
// in try/catch, so private browsing, full storage or hand-edited values never break the game.

import type {
  DailyResult,
  HostGameState,
  PersonalBest,
  PersonalBests,
  Settings,
} from "../data/types.ts";
import {
  MAX_DAILY_HISTORY_DAYS,
  MAX_PLAYED_IDS,
  parseDailyHistory,
  parseHostGame,
  parsePersonalBests,
  parsePlayedIds,
  parseSettings,
} from "../data/validateSaved.ts";

// Every key starts with this, so a future format can use "v2" without clashing.
const KEY_PREFIX = "trivia-fun:v1:";
const SETTINGS_KEY = `${KEY_PREFIX}settings`;
const PLAYED_IDS_KEY = `${KEY_PREFIX}played-ids`;
const PERSONAL_BESTS_KEY = `${KEY_PREFIX}personal-bests`;
const DAILY_HISTORY_KEY = `${KEY_PREFIX}daily-history`;
const HOST_GAME_KEY = `${KEY_PREFIX}host-game`;

// Reads and parses a saved value. Returns undefined if it is missing, unreadable or not JSON.
function readJson(key: string): unknown {
  try {
    const text = globalThis.localStorage.getItem(key);
    return text === null ? undefined : JSON.parse(text);
  } catch {
    return undefined;
  }
}

// Saves a value. If storage is unavailable or full, the app simply won't remember it.
function writeJson(key: string, value: unknown): void {
  try {
    globalThis.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Nothing to do: the game keeps working without saving.
  }
}

// True when this browser lets the app save anything (false in some private windows).
export function isStorageAvailable(): boolean {
  try {
    const testKey = `${KEY_PREFIX}test`;
    globalThis.localStorage.setItem(testKey, "1");
    globalThis.localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

// The saved theme and sound choice (defaults if nothing valid is saved).
export function loadSettings(): Settings {
  return parseSettings(readJson(SETTINGS_KEY));
}

// Remembers the theme and sound choice.
export function saveSettings(settings: Settings): void {
  writeJson(SETTINGS_KEY, settings);
}

// The IDs of questions already played in Individual and Game Master games.
export function loadPlayedIds(): string[] {
  return parsePlayedIds(readJson(PLAYED_IDS_KEY));
}

// Replaces the played list (used when a category's history is reset), keeping the newest IDs.
function savePlayedIds(playedIds: string[]): void {
  writeJson(PLAYED_IDS_KEY, playedIds.slice(-MAX_PLAYED_IDS));
}

// Who wants to hear about newly played questions (the account's history sync).
const playedIdListeners = new Set<(ids: string[]) => void>();

// Calls the listener with each batch of newly played IDs. Returns a function that stops it.
export function onPlayedIdsAdded(listener: (ids: string[]) => void): () => void {
  playedIdListeners.add(listener);
  return () => playedIdListeners.delete(listener);
}

// Adds newly played question IDs to the saved list.
export function addPlayedIds(newIds: string[]): void {
  const known = new Set(loadPlayedIds());
  const added = newIds.filter((id) => !known.has(id));
  savePlayedIds([...known, ...added]);
  if (added.length > 0) {
    for (const listener of playedIdListeners) {
      listener(added);
    }
  }
}

// All personal bests, keyed like "choice-10".
export function loadPersonalBests(): PersonalBests {
  return parsePersonalBests(readJson(PERSONAL_BESTS_KEY));
}

// Saves one personal best under its key (for example "typed-20").
export function savePersonalBest(key: string, best: PersonalBest): void {
  writeJson(PERSONAL_BESTS_KEY, { ...loadPersonalBests(), [key]: best });
}

// Every saved Daily Challenge result, oldest first.
export function loadDailyHistory(): DailyResult[] {
  return parseDailyHistory(readJson(DAILY_HISTORY_KEY));
}

// Saves a Daily Challenge result, replacing any result for the same date.
export function saveDailyResult(result: DailyResult): void {
  const others = loadDailyHistory().filter((saved) => saved.dateKey !== result.dateKey);
  writeJson(DAILY_HISTORY_KEY, [...others, result].slice(-MAX_DAILY_HISTORY_DAYS));
}

// The Game Master game in progress, or null if there is none (or it was damaged).
export function loadHostGame(): HostGameState | null {
  return parseHostGame(readJson(HOST_GAME_KEY));
}

// Saves the Game Master game so a refresh can resume it.
export function saveHostGame(game: HostGameState): void {
  writeJson(HOST_GAME_KEY, game);
}

// Forgets the Game Master game (after it ends or the host starts a new one).
export function clearHostGame(): void {
  try {
    globalThis.localStorage.removeItem(HOST_GAME_KEY);
  } catch {
    // Nothing to do: storage is unavailable.
  }
}

// "Reset my history": deletes everything this app saved, including settings.
export function resetEverything(): void {
  try {
    const appKeys: string[] = [];
    for (let index = 0; index < globalThis.localStorage.length; index += 1) {
      const key = globalThis.localStorage.key(index);
      if (key?.startsWith(KEY_PREFIX)) {
        appKeys.push(key);
      }
    }
    for (const key of appKeys) {
      globalThis.localStorage.removeItem(key);
    }
  } catch {
    // Nothing to do: storage is unavailable.
  }
}
