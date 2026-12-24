// QuestionCard.tsx
// The top of a question: progress ("3 / 10"), category and difficulty, then the question text.
// Used by the Individual game and the Daily Challenge; answers are shown by other components.

import { findCategoryByName } from "../data/categories.ts";
import { findLocalCategoryByName } from "../data/localQuestions.ts";
import type { Question } from "../data/types.ts";

// Shows where the player is in the game and the question being asked.
export function QuestionCard({
  question,
  questionNumber,
  totalQuestions,
}: {
  question: Question;
  questionNumber: number;
  totalQuestions: number;
}) {
  // The Daily Challenge still uses the old category names (temporary).
  const category =
    findCategoryByName(question.category) ?? findLocalCategoryByName(question.category);
  return (
    <section className="question-card" aria-label={`Question ${questionNumber}`}>
      <p className="progress">
        {questionNumber} / {totalQuestions}
      </p>
      <p className="question-meta">
        {category && <span aria-hidden="true">{category.emoji} </span>}
        {question.category} · {question.difficulty}
      </p>
      <h2 className="question-text">{question.question}</h2>
    </section>
  );
}
