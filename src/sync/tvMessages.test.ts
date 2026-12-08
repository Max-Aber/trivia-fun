// tvMessages.test.ts
// Checks that the TV never receives the answer early, and that bad messages are rejected.

import { describe, expect, it } from "vitest";
import type { HostGameState, PlayerScore, Question } from "../data/types.ts";
import { buildTvView, parseTvMessage } from "./tvMessages.ts";

const question: Question = {
  id: "sci-0001",
  question: "What planet is known as the Red Planet?",
  answer: "Mars",
  acceptedAnswers: ["Mars"],
  wrongOptions: ["Venus", "Jupiter", "Saturn"],
  category: "Science",
  difficulty: "easy",
  funFact: "A day on it lasts about 24 hours and 37 minutes.",
};

function makeGame(changes: Partial<HostGameState> = {}): HostGameState {
  return {
    players: ["Ana", "Ben", "Cy"],
    targetPoints: 3,
    showOptionsOnTv: true,
    categories: ["sci"],
    difficulties: ["easy"],
    scoreChanges: [],
    currentQuestionId: "sci-0001",
    currentOptions: ["Venus", "Mars", "Saturn", "Jupiter"],
    isRevealed: false,
    areChoicesOnTv: true,
    questionsAsked: 1,
    hasEnded: false,
    ...changes,
  };
}

const scores: PlayerScore[] = [
  { name: "Ana", score: 1 },
  { name: "Ben", score: 3 },
  { name: "Cy", score: 1 },
];

describe("buildTvView", () => {
  it("leaves out the answer and fun fact before Reveal", () => {
    const view = buildTvView(makeGame(), question, scores);
    const sent = JSON.stringify(view);
    // "Mars" is also an option, so check the answer is not sent anywhere but the options.
    expect(JSON.stringify({ ...view, options: [] })).not.toContain("Mars");
    expect(sent).not.toContain(question.funFact);
    expect("reveal" in view).toBe(false);
    expect(sent).not.toContain("reveal");
  });

  it("does not contain the answer at all when options are hidden", () => {
    const view = buildTvView(makeGame({ areChoicesOnTv: false }), question, scores);
    expect(JSON.stringify(view)).not.toContain("Mars");
    expect(view.options).toEqual([]);
  });

  it("adds the answer and fun fact after Reveal", () => {
    const view = buildTvView(makeGame({ isRevealed: true }), question, scores);
    expect(view.reveal).toEqual({ answer: "Mars", funFact: question.funFact });
  });

  it("sorts scores highest first and keeps tied players in order", () => {
    const view = buildTvView(makeGame(), question, scores);
    expect(view.scores.map((entry) => entry.name)).toEqual(["Ben", "Ana", "Cy"]);
  });

  it("names a winner only when the game ended and someone reached the target", () => {
    expect(buildTvView(makeGame(), question, scores).winnerName).toBeNull();
    const ended = buildTvView(makeGame({ hasEnded: true }), question, scores);
    expect(ended.winnerName).toBe("Ben");
    expect(ended.phase).toBe("finished");
    const endedEarly = buildTvView(
      makeGame({ hasEnded: true, targetPoints: 10 }),
      question,
      scores,
    );
    expect(endedEarly.winnerName).toBeNull();
  });

  it("shows no question before the first one", () => {
    const view = buildTvView(makeGame({ questionsAsked: 0 }), null, scores);
    expect(view.question).toBeNull();
    expect(view.options).toEqual([]);
  });
});

describe("parseTvMessage", () => {
  const validView = buildTvView(makeGame({ isRevealed: true }), question, scores);

  function stateWith(changes: Record<string, unknown>): unknown {
    return { type: "tvState", view: { ...validView, ...changes } };
  }

  it("accepts valid messages", () => {
    expect(parseTvMessage({ type: "tvHello" })).toEqual({ type: "tvHello" });
    expect(parseTvMessage({ type: "tvState", view: null })).toEqual({
      type: "tvState",
      view: null,
    });
    const message = { type: "tvState", view: validView };
    expect(parseTvMessage(message)).toEqual(message);
    const preReveal = { type: "tvState", view: buildTvView(makeGame(), question, scores) };
    expect(parseTvMessage(preReveal)).toEqual(preReveal);
  });

  it("rejects non-objects and unknown types", () => {
    for (const value of [null, undefined, "tvHello", 7, [], { type: "tvBye" }]) {
      expect(parseTvMessage(value)).toBeNull();
    }
  });

  it("rejects extra fields", () => {
    expect(parseTvMessage({ type: "tvHello", extra: 1 })).toBeNull();
    expect(parseTvMessage(stateWith({ isAdmin: true }))).toBeNull();
  });

  it("rejects wrong field types", () => {
    expect(parseTvMessage({ type: "tvState" })).toBeNull();
    expect(parseTvMessage(stateWith({ phase: "lobby" }))).toBeNull();
    expect(parseTvMessage(stateWith({ options: "Mars" }))).toBeNull();
    expect(parseTvMessage(stateWith({ reveal: undefined }))).toBeNull();
    expect(parseTvMessage(stateWith({ winnerName: 5 }))).toBeNull();
  });

  it("rejects strings over the limit", () => {
    const longText = "x".repeat(501);
    const longQuestion = { text: longText, category: "Science", difficulty: "easy" };
    expect(parseTvMessage(stateWith({ question: longQuestion }))).toBeNull();
    const longName = [{ name: "x".repeat(25), score: 1 }];
    expect(parseTvMessage(stateWith({ scores: longName }))).toBeNull();
  });

  it("rejects 13 players and 5 options", () => {
    const thirteen = Array.from({ length: 13 }, (_, index) => ({ name: `P${index}`, score: 0 }));
    expect(parseTvMessage(stateWith({ scores: thirteen }))).toBeNull();
    expect(parseTvMessage(stateWith({ options: ["a", "b", "c", "d", "e"] }))).toBeNull();
  });

  it("rejects negative or non-whole scores", () => {
    expect(parseTvMessage(stateWith({ scores: [{ name: "Ana", score: -1 }] }))).toBeNull();
    expect(parseTvMessage(stateWith({ scores: [{ name: "Ana", score: 1.5 }] }))).toBeNull();
    expect(parseTvMessage(stateWith({ questionNumber: -1 }))).toBeNull();
  });

  it("keeps a <script> string as plain text", () => {
    const script = "<script>x</script>";
    const message = stateWith({ scores: [{ name: script, score: 0 }] });
    const parsed = parseTvMessage(message);
    expect(parsed).toEqual(message);
    expect(parsed?.type === "tvState" ? parsed.view?.scores[0]?.name : null).toBe(script);
  });
});
