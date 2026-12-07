// SoloSetup.tsx
// The Individual setup form: timer, answer type, question count, categories and difficulty.
// The choices and their defaults live in the constant block below.

import { Button } from "../components/Button.tsx";
import { CategoryPicker } from "../components/CategoryPicker.tsx";
import { DifficultyPicker } from "../components/DifficultyPicker.tsx";
import { CATEGORY_PREFIXES } from "../data/categories.ts";
import type { AnswerType, CategoryPrefix, Difficulty } from "../data/types.ts";
import { DIFFICULTIES } from "../data/validate.ts";

// ---- Individual game choices (null seconds = no timer) ----
const TIMER_CHOICES: readonly (number | null)[] = [10, 15, 20, 30, null];
const ANSWER_TYPE_CHOICES: readonly AnswerType[] = ["choice", "typed"];
const ANSWER_TYPE_LABELS: Record<AnswerType, string> = {
  choice: "Multiple choice",
  typed: "Typed",
};
const QUESTION_COUNT_CHOICES: readonly number[] = [5, 10, 20, 30, 50];

// Everything the player picks before an Individual game.
export interface SoloChoices {
  secondsPerQuestion: number | null;
  answerType: AnswerType;
  questionCount: number;
  categories: CategoryPrefix[];
  difficulties: Difficulty[];
}

// The choices a new player starts with.
export const DEFAULT_SOLO_CHOICES: SoloChoices = {
  secondsPerQuestion: 20,
  answerType: "choice",
  questionCount: 10,
  categories: [...CATEGORY_PREFIXES],
  difficulties: [...DIFFICULTIES],
};

// Why Start is disabled, or null when the game can start.
function startProblem(choices: SoloChoices): string | null {
  if (choices.categories.length === 0) {
    return "Pick at least one category.";
  }
  if (choices.difficulties.length === 0) {
    return "Pick at least one difficulty.";
  }
  return null;
}

// A labelled row of single-choice chips.
function ChoiceRow<T>(props: {
  label: string;
  values: readonly T[];
  selected: T;
  describe: (value: T) => string;
  onPick: (value: T) => void;
}) {
  return (
    <div className="field">
      <span className="field-label">{props.label}</span>
      <div className="row" role="group" aria-label={props.label}>
        {props.values.map((value) => (
          <button
            key={props.describe(value)}
            type="button"
            className="chip"
            aria-pressed={value === props.selected}
            onClick={() => props.onPick(value)}
          >
            {props.describe(value)}
          </button>
        ))}
      </div>
    </div>
  );
}

// The setup form; message is a note from the last attempt (like "no questions match").
export function SoloSetup({
  choices,
  message,
  onChange,
  onStart,
}: {
  choices: SoloChoices;
  message: string | null;
  onChange: (choices: SoloChoices) => void;
  onStart: () => void;
}) {
  const problem = startProblem(choices);
  return (
    <main className="screen fade-in">
      <header className="screen-header">
        <h1 className="screen-title">Individual</h1>
        <a className="link" href="#/">
          ← Home
        </a>
      </header>
      <ChoiceRow
        label="Time per question"
        values={TIMER_CHOICES}
        selected={choices.secondsPerQuestion}
        describe={(seconds) => (seconds === null ? "No timer" : `${seconds} s`)}
        onPick={(seconds) => onChange({ ...choices, secondsPerQuestion: seconds })}
      />
      <ChoiceRow
        label="Answer type"
        values={ANSWER_TYPE_CHOICES}
        selected={choices.answerType}
        describe={(answerType) => ANSWER_TYPE_LABELS[answerType]}
        onPick={(answerType) => onChange({ ...choices, answerType })}
      />
      <ChoiceRow
        label="Number of questions"
        values={QUESTION_COUNT_CHOICES}
        selected={choices.questionCount}
        describe={(count) => String(count)}
        onPick={(questionCount) => onChange({ ...choices, questionCount })}
      />
      <div className="field">
        <span className="field-label">Categories</span>
        <CategoryPicker
          selected={choices.categories}
          onChange={(categories) => onChange({ ...choices, categories })}
        />
      </div>
      <div className="field">
        <span className="field-label">Difficulty</span>
        <DifficultyPicker
          selected={choices.difficulties}
          onChange={(difficulties) => onChange({ ...choices, difficulties })}
        />
      </div>
      {message && (
        <p className="note" role="status">
          {message}
        </p>
      )}
      <Button variant="primary" disabled={problem !== null} onClick={onStart}>
        Start
      </Button>
      {problem && <p className="muted">{problem}</p>}
    </main>
  );
}
