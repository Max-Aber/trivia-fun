// HostQuestionArea.tsx
// The host's view of the current question: text, options, the answer and the fun fact.
// The host always sees the answer; only the TV waits for Reveal. Used by HostPlay.

import { Button } from "../components/Button.tsx";
import type { Question } from "../data/types.ts";
import type { LoadState } from "./HostPlay.tsx";

// The question, answer, options and fun fact, or why they can't be shown.
export function HostQuestionArea(props: {
  loadState: LoadState;
  question: Question | null;
  options: readonly string[];
  hasNoMatch: boolean;
  onRetry: () => void;
}) {
  const { loadState, question } = props;
  if (loadState.status === "failed") {
    return (
      <div className="stack">
        <p className="error-message">{loadState.message}</p>
        <Button onClick={props.onRetry}>Try again</Button>
      </div>
    );
  }
  if (props.hasNoMatch) {
    return <p className="error-message">No questions match these categories and difficulties.</p>;
  }
  if (loadState.status === "loading" || question === null) {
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
      <p className="fun-fact">{question.funFact}</p>
    </section>
  );
}
