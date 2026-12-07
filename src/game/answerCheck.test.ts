import { describe, expect, it } from "vitest";
import { checkTypedAnswer, normalise } from "./answerCheck.ts";

function answer(text: string, acceptedAnswers: string[] = []) {
  return { answer: text, acceptedAnswers };
}

describe("normalise", () => {
  it("lowercases, strips accents, punctuation and a leading article", () => {
    expect(normalise("  The Beatles! ")).toBe("beatles");
    expect(normalise("Pelé")).toBe("pele");
    expect(normalise("Tom & Jerry")).toBe("tom and jerry");
  });
});

describe("checkTypedAnswer", () => {
  it("accepts an exact answer", () => {
    expect(checkTypedAnswer("Paris", answer("Paris"))).toBe(true);
  });
  it("ignores case", () => {
    expect(checkTypedAnswer("pARIS", answer("Paris"))).toBe(true);
  });
  it("ignores accents", () => {
    expect(checkTypedAnswer("pele", answer("Pelé"))).toBe(true);
  });
  it("ignores a leading article", () => {
    expect(checkTypedAnswer("Beatles", answer("The Beatles"))).toBe(true);
  });
  it("accepts an accepted answer", () => {
    expect(checkTypedAnswer("USA", answer("United States", ["USA"]))).toBe(true);
  });
  it("accepts 1 typo on a medium word", () => {
    expect(checkTypedAnswer("Pariss", answer("Paris"))).toBe(true);
    expect(checkTypedAnswer("Parus", answer("Paris"))).toBe(true);
    expect(checkTypedAnswer("Porus", answer("Paris"))).toBe(false);
  });
  it("accepts 2 typos on a long word", () => {
    expect(checkTypedAnswer("Shakspear", answer("Shakespeare"))).toBe(true);
  });
  it("rejects 3 typos on a long word", () => {
    expect(checkTypedAnswer("Shakspr", answer("Shakespeare"))).toBe(false);
  });
  it("rejects 1 typo on a short word", () => {
    expect(checkTypedAnswer("cot", answer("cat"))).toBe(false);
  });
  it("rejects a year off by one", () => {
    expect(checkTypedAnswer("1946", answer("1945"))).toBe(false);
    expect(checkTypedAnswer("1945", answer("1945"))).toBe(true);
  });
  it("rejects empty or blank input", () => {
    expect(checkTypedAnswer("", answer("Paris"))).toBe(false);
    expect(checkTypedAnswer("   ", answer("Paris"))).toBe(false);
  });
  it("cuts very long input to 100 characters", () => {
    expect(checkTypedAnswer("a".repeat(100) + "Paris", answer("a".repeat(100)))).toBe(true);
  });
  it("compares symbol-only answers exactly", () => {
    expect(checkTypedAnswer("@", answer("@"))).toBe(true);
    expect(checkTypedAnswer(" @ ", answer("@"))).toBe(true);
    expect(checkTypedAnswer("#", answer("@"))).toBe(false);
  });
  it("never matches punctuation-only input to a normal answer", () => {
    expect(checkTypedAnswer("!!", answer("Paris"))).toBe(false);
  });
});
