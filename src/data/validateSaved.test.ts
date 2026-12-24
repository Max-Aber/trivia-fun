// validateSaved.test.ts
// Tests that corrupt, hand-edited or malicious saved data falls back safely.

import { describe, expect, it } from "vitest";
import type { HostGameState } from "./types.ts";
import {
  DEFAULT_SETTINGS,
  MAX_PLAYED_IDS,
  parseDailyHistory,
  parseHostGame,
  parsePersonalBests,
  parsePlayedIds,
  parseSettings,
} from "./validateSaved.ts";

const goodHostGame: HostGameState = {
  players: ["Ana", "Bo"],
  targetPoints: 10,
  showOptionsOnTv: true,
  categories: ["general_knowledge", "science"],
  difficulties: ["easy"],
  scoreChanges: [{ playerName: "Ana", delta: 1 }],
  currentQuestion: {
    id: "622a1c377cc59eab6f95055f",
    question: "What is the official currency of Japan?",
    answer: "Yen",
    acceptedAnswers: [],
    wrongOptions: ["Won", "Yuan", "Baht"],
    category: "Geography",
    difficulty: "easy",
    funFact: "",
  },
  currentOptions: ["Yen", "Won", "Yuan", "Baht"],
  isRevealed: false,
  areChoicesOnTv: false,
  questionsAsked: 1,
  hasEnded: false,
};

describe("parseSettings", () => {
  it("reads valid settings", () => {
    expect(parseSettings({ theme: "neon-night", isSoundOn: true })).toEqual({
      theme: "neon-night",
      isSoundOn: true,
    });
  });

  it("falls back to defaults for junk", () => {
    expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings({ theme: "<script>", isSoundOn: "yes" })).toEqual(DEFAULT_SETTINGS);
  });
});

describe("parsePlayedIds", () => {
  it("keeps only valid IDs", () => {
    expect(parsePlayedIds(["gen-0001", 5, "<b>", "sci-0002"])).toEqual(["gen-0001", "sci-0002"]);
    expect(parsePlayedIds("gen-0001")).toEqual([]);
  });

  it("keeps only the newest IDs when the list is too long", () => {
    const manyIds = Array.from({ length: MAX_PLAYED_IDS + 5 }, () => "gen-0001");
    expect(parsePlayedIds(manyIds)).toHaveLength(MAX_PLAYED_IDS);
  });
});

describe("parsePersonalBests", () => {
  it("keeps valid bests and drops broken ones", () => {
    const saved = {
      "choice-10": { score: 8, totalTimeMs: 60000 },
      "typed-5": { score: "lots", totalTimeMs: 1 },
      hack: { score: 1, totalTimeMs: 1 },
    };
    expect(parsePersonalBests(saved)).toEqual({ "choice-10": { score: 8, totalTimeMs: 60000 } });
    expect(parsePersonalBests([])).toEqual({});
  });
});

describe("parseDailyHistory", () => {
  it("keeps valid days and drops broken ones", () => {
    const good = { dateKey: "2026-12-07", score: 1, totalTimeMs: 5000, answers: [true, false] };
    const saved = [
      good,
      { ...good, dateKey: "yesterday" },
      { ...good, score: 3 },
      { ...good, answers: ["yes"] },
    ];
    expect(parseDailyHistory(saved)).toEqual([good]);
    expect(parseDailyHistory({})).toEqual([]);
  });
});

describe("parseHostGame", () => {
  it("reads a valid saved game", () => {
    expect(parseHostGame(goodHostGame)).toEqual(goodHostGame);
  });

  it("reads a game saved before Show choices existed, using the setup choice", () => {
    const olderGame: Record<string, unknown> = { ...goodHostGame };
    delete olderGame.areChoicesOnTv;
    expect(parseHostGame(olderGame)?.areChoicesOnTv).toBe(goodHostGame.showOptionsOnTv);
    expect(parseHostGame({ ...goodHostGame, areChoicesOnTv: "yes" })).toBeNull();
  });

  it("drops extra fields", () => {
    expect(parseHostGame({ ...goodHostGame, evil: "<script>" })).toEqual(goodHostGame);
  });

  it("rejects broken games", () => {
    const brokenGames = [
      "not a game",
      { ...goodHostGame, targetPoints: 0 },
      { ...goodHostGame, players: ["Ana", "ana"] },
      { ...goodHostGame, players: ["x".repeat(30)] },
      { ...goodHostGame, scoreChanges: [{ playerName: "Zed", delta: 1 }] },
      { ...goodHostGame, scoreChanges: [{ playerName: "Ana", delta: 5 }] },
      { ...goodHostGame, categories: ["zzz"] },
      { ...goodHostGame, currentQuestion: { id: "nope" } },
      { ...goodHostGame, questionsAsked: 200000 },
      { ...goodHostGame, players: ["Ana"], scoreChanges: [] },
      { ...goodHostGame, categories: [] },
      { ...goodHostGame, difficulties: [] },
    ];
    for (const game of brokenGames) {
      expect(parseHostGame(game)).toBeNull();
    }
  });
});

describe("parseHostGame score replay", () => {
  it("rejects saved changes that would push a score below 0 or past the target", () => {
    const belowZero = { ...goodHostGame, scoreChanges: [{ playerName: "Ana", delta: -1 }] };
    const tooMany = Array.from({ length: 11 }, () => ({ playerName: "Ana", delta: 1 }));
    expect(parseHostGame(belowZero)).toBeNull();
    expect(parseHostGame({ ...goodHostGame, scoreChanges: tooMany })).toBeNull();
  });
});
