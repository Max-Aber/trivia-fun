// HostQuestionArea.tsx
// The host's view of the current question: text, options, the answer and the fun fact.
// The host always sees the answer; only the TV waits for Reveal. Used by HostPlay.

import { Button } from "../components/Button.tsx";
import type { Question } from "../data/types.ts";
import type { SupplyState } from "../hooks/useHostQuestions.ts";

// The question, answer, options and fun fact, or why they can't be shown.
export function HostQuestionArea(props: {
  supply: SupplyState;
  question: Question | null;
  options: readonly string[];
  onRetry: () => void;
}) {
  const { supply, question } = props;
  if (supply.status === "failed") {
    return (
      <div className="stack">
        <p className="error-message">{supply.message}</p>
        <Button onClick={props.onRetry}>Try again</Button>
      </div>
    );
  }
  if (supply.status === "noMatch") {
    return <p className="error-message">No questions match these categories and difficulties.</p>;
  }
  if (supply.status === "loading" || question === null) {
    return <p className="muted">Loading questions…</p>;
  }
  return (
    <section className="question-card stack">
      <p className="question-meta">
        {question.category} · {question.difficulty}
      </p>
      <p className="question-text">{question.question}</p>
      <ol className="options-grid">
        {props.options.map((option) => (
          <li key={option} className={option === question.answer ? "option-correct" : undefined}>
            {option}
          </li>
        ))}
      </ol>
      <p className="answer-reveal">
        Answer: {question.answer}
        {question.acceptedAnswers.length > 0 && ` (also: ${question.acceptedAnswers.join(", ")})`}
      </p>
      {question.funFact && <p className="fun-fact">{question.funFact}</p>}
    </section>
  );
}
