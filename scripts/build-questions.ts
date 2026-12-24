// build-questions.ts
// Checks every master question file in data/questions/ and writes slim copies for players
// to public/questions/ (without the editor-only "sources" and "timeSensitive" fields).
// Runs automatically before dev, build and test. Any problem stops with the question ID named.
// Uses only Node's standard library; Node 24 runs this TypeScript file directly.

import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import {
  findQuestionProblems,
  LOCAL_CATEGORIES,
  type CategoryIndexEntry,
  type MasterQuestion,
} from "../src/data/localQuestions.ts";
import type { Question } from "../src/data/types.ts";
import { isRecord } from "../src/data/validate.ts";

const SOURCE_FOLDER = "data/questions";
const OUTPUT_FOLDER = "public/questions";

// Reads, checks and writes all question files. Throws an Error listing every problem found.
export function buildQuestions(sourceFolder: string, outputFolder: string): void {
  const problems: string[] = [];
  const seenIds = new Set<string>();
  const slimFiles = new Map<string, Question[]>();
  const index: CategoryIndexEntry[] = [];

  const fileNames = readdirSync(sourceFolder).filter((name) => name.endsWith(".json"));
  for (const fileName of fileNames) {
    if (!LOCAL_CATEGORIES.some((category) => `${category.prefix}.json` === fileName)) {
      problems.push(`${fileName}: is not a known category file`);
    }
  }

  for (const category of LOCAL_CATEGORIES) {
    const fileName = `${category.prefix}.json`;
    if (!fileNames.includes(fileName)) {
      problems.push(`${fileName}: file is missing`);
      continue;
    }
    const filePath = join(sourceFolder, fileName);
    const questions = readMasterFile(filePath, category.prefix, seenIds, problems);
    slimFiles.set(category.prefix, questions.map(toSlimQuestion));
    index.push({
      prefix: category.prefix,
      name: category.name,
      counts: countByDifficulty(questions),
    });
  }

  if (problems.length > 0) {
    throw new Error(`Question data has ${problems.length} problem(s):\n${problems.join("\n")}`);
  }
  writeOutput(outputFolder, slimFiles, index);
}

// Reads one category file and checks every question in it, adding any problems to the list.
function readMasterFile(
  filePath: string,
  prefix: string,
  seenIds: Set<string>,
  problems: string[],
): MasterQuestion[] {
  let content: unknown;
  try {
    content = JSON.parse(readFileSync(filePath, "utf8"));
  } catch (error) {
    problems.push(`${filePath}: is not valid JSON (${String(error)})`);
    return [];
  }
  if (!Array.isArray(content)) {
    problems.push(`${filePath}: must contain a list of questions`);
    return [];
  }
  const questions: MasterQuestion[] = [];
  for (const [position, item] of content.entries()) {
    const id = isRecord(item) && typeof item.id === "string" ? item.id : `item #${position + 1}`;
    const itemProblems = findQuestionProblems(item, true);
    if (!id.startsWith(`${prefix}-`)) itemProblems.push(`ID must start with "${prefix}-"`);
    if (seenIds.has(id)) itemProblems.push("ID is used more than once");
    seenIds.add(id);
    for (const problem of itemProblems) problems.push(`${id} (${filePath}): ${problem}`);
    if (itemProblems.length === 0) {
      // Safe: findQuestionProblems has confirmed every field and type.
      questions.push(item as MasterQuestion);
    }
  }
  return questions;
}

// Keeps only the fields players need.
function toSlimQuestion(master: MasterQuestion): Question {
  return {
    id: master.id,
    question: master.question,
    answer: master.answer,
    acceptedAnswers: master.acceptedAnswers,
    wrongOptions: master.wrongOptions,
    category: master.category,
    difficulty: master.difficulty,
    funFact: master.funFact,
  };
}

// Counts how many questions of each difficulty a category has.
function countByDifficulty(questions: Question[]): CategoryIndexEntry["counts"] {
  const counts = { easy: 0, medium: 0, hard: 0 };
  for (const question of questions) {
    counts[question.difficulty] += 1;
  }
  return counts;
}

// Replaces the output folder with fresh slim files and the index.
function writeOutput(
  outputFolder: string,
  slimFiles: Map<string, Question[]>,
  index: CategoryIndexEntry[],
): void {
  if (existsSync(outputFolder)) {
    rmSync(outputFolder, { recursive: true });
  }
  mkdirSync(outputFolder, { recursive: true });
  for (const [prefix, questions] of slimFiles) {
    writeFileSync(join(outputFolder, `${prefix}.json`), JSON.stringify(questions));
  }
  writeFileSync(join(outputFolder, "index.json"), JSON.stringify(index));
}

// When run as a script (not imported by a test), build the real data and report the result.
// Compares file paths because test runners can report import.meta.main as true on import,
// which would rebuild public/questions while other tests are reading it.
const isRunDirectly =
  process.argv[1] !== undefined && resolve(process.argv[1]) === import.meta.filename;
if (isRunDirectly) {
  try {
    buildQuestions(SOURCE_FOLDER, OUTPUT_FOLDER);
    process.stdout.write(`Questions checked and written to ${OUTPUT_FOLDER}/\n`);
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exit(1);
  }
}
