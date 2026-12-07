// build-questions.test.ts
// Tests the question build step: the real data passes, every kind of broken question fails
// with its ID in the message, and the output files never contain editor-only fields.

import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { buildQuestions } from "./build-questions.ts";

type EditableQuestion = Record<string, unknown>;

const temporaryFolders: string[] = [];

// Makes an empty temporary folder that is deleted after each test.
function makeTemporaryFolder(): string {
  const folder = mkdtempSync(join(tmpdir(), "trivia-fun-test-"));
  temporaryFolders.push(folder);
  return folder;
}

// Copies the real data, lets the test break the first general question, and returns the folder.
function copyDataWithBrokenQuestion(breakQuestion: (question: EditableQuestion) => void): string {
  const sourceFolder = makeTemporaryFolder();
  cpSync("data/questions", sourceFolder, { recursive: true });
  const filePath = join(sourceFolder, "gen.json");
  const questions = JSON.parse(readFileSync(filePath, "utf8")) as EditableQuestion[];
  const firstQuestion = questions[0];
  if (firstQuestion) {
    breakQuestion(firstQuestion);
  }
  writeFileSync(filePath, JSON.stringify(questions));
  return sourceFolder;
}

afterEach(() => {
  for (const folder of temporaryFolders.splice(0)) {
    rmSync(folder, { recursive: true, force: true });
  }
});

describe("buildQuestions", () => {
  it("passes on the real data and writes 20 slim files plus an index", () => {
    const outputFolder = makeTemporaryFolder();
    buildQuestions("data/questions", outputFolder);
    expect(readdirSync(outputFolder)).toHaveLength(21);
    for (const fileName of readdirSync(outputFolder)) {
      const text = readFileSync(join(outputFolder, fileName), "utf8");
      expect(text).not.toContain("sources");
      expect(text).not.toContain("timeSensitive");
    }
  });

  const brokenCases: [string, (question: EditableQuestion) => void][] = [
    ["missing field", (question) => delete question.funFact],
    ["extra field", (question) => (question.notes = "hi")],
    ["wrong type", (question) => (question.timeSensitive = "no")],
    ["empty answer", (question) => (question.answer = "")],
    ["too long question", (question) => (question.question = "x".repeat(600))],
    ["two wrong options", (question) => (question.wrongOptions = ["A", "B"])],
    [
      "wrong option equals answer",
      (question) => (question.wrongOptions = ["A", "B", String(question.answer)]),
    ],
    ["wrong category", (question) => (question.category = "Science")],
    ["duplicate ID", (question) => (question.id = "gen-0002")],
  ];

  for (const [caseName, breakQuestion] of brokenCases) {
    it(`fails with the question ID for: ${caseName}`, () => {
      const sourceFolder = copyDataWithBrokenQuestion(breakQuestion);
      const run = () => buildQuestions(sourceFolder, makeTemporaryFolder());
      expect(run).toThrow(/gen-000[12]/);
    });
  }

  it("fails when an ID has the wrong prefix", () => {
    const sourceFolder = copyDataWithBrokenQuestion((question) => (question.id = "sci-9999"));
    expect(() => buildQuestions(sourceFolder, makeTemporaryFolder())).toThrow(/sci-9999/);
  });

  it("fails when a category file is missing", () => {
    const sourceFolder = makeTemporaryFolder();
    cpSync("data/questions", sourceFolder, { recursive: true });
    rmSync(join(sourceFolder, "mat.json"));
    expect(() => buildQuestions(sourceFolder, makeTemporaryFolder())).toThrow(/mat\.json/);
  });
});
