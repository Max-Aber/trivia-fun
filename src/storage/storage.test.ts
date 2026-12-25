// storage.test.ts
// Tests that saving and reading works, and that corrupt data or a broken storage never crash.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  addPlayedIds,
  clearHostGame,
  isStorageAvailable,
  loadDailyHistory,
  loadHostGame,
  loadPersonalBests,
  loadPlayedIds,
  onPlayedIdsAdded,
  loadSettings,
  resetEverything,
  saveDailyResult,
  saveHostGame,
  savePersonalBest,
  saveSettings,
} from "./storage.ts";
import { DEFAULT_SETTINGS } from "../data/validateSaved.ts";
import type { HostGameState } from "../data/types.ts";

// A tiny in-memory stand-in for the browser's localStorage.
function createFakeStorage() {
  const values = new Map<string, string>();
  return {
    values,
    get length() {
      return values.size;
    },
    key: (index: number) => [...values.keys()][index] ?? null,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
    removeItem: (key: string) => void values.delete(key),
  };
}

// A localStorage that throws on every call, like some private browsing windows.
const brokenStorage = {
  get length(): number {
    throw new Error("denied");
  },
  key: () => {
    throw new Error("denied");
  },
  getItem: () => {
    throw new Error("denied");
  },
  setItem: () => {
    throw new Error("denied");
  },
  removeItem: () => {
    throw new Error("denied");
  },
};

let fakeStorage = createFakeStorage();

beforeEach(() => {
  fakeStorage = createFakeStorage();
  vi.stubGlobal("localStorage", fakeStorage);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("storage with a working localStorage", () => {
  it("saves and reads settings under the versioned prefix", () => {
    saveSettings({ theme: "paper-light", isSoundOn: true });
    expect(loadSettings()).toEqual({ theme: "paper-light", isSoundOn: true });
    expect([...fakeStorage.values.keys()]).toEqual(["trivia-fun:v1:settings"]);
  });

  it("adds played IDs without duplicates", () => {
    addPlayedIds(["gen-0001", "gen-0002"]);
    addPlayedIds(["gen-0002", "sci-0001"]);
    expect(loadPlayedIds()).toEqual(["gen-0001", "gen-0002", "sci-0001"]);
  });

  it("tells listeners only about new IDs, until they stop listening", () => {
    const heard: string[][] = [];
    const stop = onPlayedIdsAdded((ids) => heard.push(ids));
    addPlayedIds(["gen-0001"]);
    addPlayedIds(["gen-0001", "gen-0002"]);
    stop();
    addPlayedIds(["gen-0003"]);
    expect(heard).toEqual([["gen-0001"], ["gen-0002"]]);
  });

  it("keeps one daily result per date", () => {
    const result = { dateKey: "2026-12-07", score: 2, totalTimeMs: 1000, answers: [true, true] };
    saveDailyResult({ ...result, score: 1, answers: [true, false] });
    saveDailyResult(result);
    expect(loadDailyHistory()).toEqual([result]);
  });

  it("saves personal bests per key", () => {
    savePersonalBest("choice-10", { score: 7, totalTimeMs: 100 });
    savePersonalBest("typed-5", { score: 5, totalTimeMs: 50 });
    expect(Object.keys(loadPersonalBests())).toEqual(["choice-10", "typed-5"]);
  });

  it("saves, reads and clears the host game", () => {
    const game: HostGameState = {
      players: ["Ana", "Bo"],
      targetPoints: 5,
      showOptionsOnTv: false,
      categories: ["music"],
      difficulties: ["hard"],
      scoreChanges: [],
      currentQuestion: null,
      currentOptions: [],
      isRevealed: false,
      areChoicesOnTv: false,
      questionsAsked: 0,
      hasEnded: false,
    };
    saveHostGame(game);
    expect(loadHostGame()).toEqual(game);
    clearHostGame();
    expect(loadHostGame()).toBeNull();
  });

  it("falls back to defaults for corrupt JSON and wrong shapes", () => {
    fakeStorage.setItem("trivia-fun:v1:settings", "{not json");
    fakeStorage.setItem("trivia-fun:v1:played-ids", '{"a":1}');
    fakeStorage.setItem("trivia-fun:v1:host-game", '"<script>alert(1)</script>"');
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
    expect(loadPlayedIds()).toEqual([]);
    expect(loadHostGame()).toBeNull();
  });

  it("reset removes only this app's keys", () => {
    fakeStorage.setItem("other-app", "keep me");
    saveSettings({ theme: "neon-night", isSoundOn: false });
    addPlayedIds(["gen-0001"]);
    resetEverything();
    expect([...fakeStorage.values.keys()]).toEqual(["other-app"]);
  });
});

describe("storage when localStorage throws", () => {
  it("never crashes and returns safe defaults", () => {
    vi.stubGlobal("localStorage", brokenStorage);
    expect(isStorageAvailable()).toBe(false);
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
    expect(() => saveSettings(DEFAULT_SETTINGS)).not.toThrow();
    expect(() => addPlayedIds(["gen-0001"])).not.toThrow();
    expect(() => resetEverything()).not.toThrow();
    expect(() => clearHostGame()).not.toThrow();
    expect(loadHostGame()).toBeNull();
  });
});
