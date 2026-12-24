// loadQuestions.test.ts
// Tests how questions are requested from the API, using a stand-in for fetch (no network).

import { afterEach, describe, expect, it, vi } from "vitest";
import { loadApiQuestions, QuestionLoadError } from "./loadQuestions.ts";

// A reply holding `count` good questions whose IDs start at `firstNumber`.
function reply(firstNumber: number, count: number): Response {
  const questions = Array.from({ length: count }, (_, index) => ({
    id: `question-${firstNumber + index}`,
    category: "music",
    difficulty: "easy",
    question: { text: "Q?" },
    correctAnswer: "A",
    incorrectAnswers: ["B", "C", "D"],
  }));
  return Response.json(questions);
}

// Loads with fixed filters; isEnough is true once `wanted` questions are collected.
function load(wanted: number) {
  return loadApiQuestions(["music"], ["easy"], (questions) => questions.length >= wanted);
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("loadApiQuestions", () => {
  it("asks for the chosen filters and stops once there are enough", async () => {
    const fakeFetch = vi.fn().mockResolvedValue(reply(0, 50));
    vi.stubGlobal("fetch", fakeFetch);
    expect(await load(10)).toHaveLength(50);
    expect(fakeFetch).toHaveBeenCalledTimes(1);
    const address = String(fakeFetch.mock.calls[0]?.[0]);
    expect(address).toContain("categories=music&difficulties=easy");
  });

  it("asks again, at most 3 times, and drops duplicates", async () => {
    const fakeFetch = vi.fn().mockImplementation(() => Promise.resolve(reply(0, 50)));
    vi.stubGlobal("fetch", fakeFetch);
    expect(await load(1000)).toHaveLength(50);
    expect(fakeFetch).toHaveBeenCalledTimes(3);
  });

  it("keeps what it has if a later request fails", async () => {
    const fakeFetch = vi
      .fn()
      .mockResolvedValueOnce(reply(0, 50))
      .mockRejectedValue(new Error("offline"));
    vi.stubGlobal("fetch", fakeFetch);
    expect(await load(100)).toHaveLength(50);
  });

  it("explains when the service is busy", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("", { status: 429 })));
    await expect(load(1)).rejects.toThrow(QuestionLoadError);
    await expect(load(1)).rejects.toThrow("busy");
  });
});
