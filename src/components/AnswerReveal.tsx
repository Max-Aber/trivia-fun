// AnswerReveal.tsx
// Shown after answering: right or wrong (as a word and icon), the correct answer, the fun fact,
// and a Next button (Enter also works). Enter that submitted a typed answer cannot also press
// Next: the submit happens after that key press has finished, before this listens.

import { useKeyboard } from "../hooks/useKeyboard.ts";
import type { Question } from "../data/types.ts";
import { Button } from "./Button.tsx";

// The words announced for each result.
function resultText(isCorrect: boolean, isTimeUp: boolean): string {
  if (isCorrect) {
    return "✓ Correct";
  }
  if (isTimeUp) {
    return "⏱ Time's up";
  }
  return "✗ Wrong";
}

// The result of one question, with "I was right" when onMarkRight is given and it was wrong.
export function AnswerReveal({
  question,
  isCorrect,
  isTimeUp,
  onNext,
  onMarkRight,
  nextLabel = "Next",
}: {
  question: Pick<Question, "answer" | "funFact">;
  isCorrect: boolean;
  isTimeUp: boolean;
  onNext: () => void;
  onMarkRight?: () => void;
  nextLabel?: string;
}) {
  useKeyboard({ Enter: onNext });

  return (
    <section className="answer-reveal fade-in">
      <p className={isCorrect ? "result-correct" : "result-wrong"} role="status" aria-live="polite">
        {resultText(isCorrect, isTimeUp)}
      </p>
      <p>
        Answer: <strong>{question.answer}</strong>
      </p>
      {question.funFact && <p className="fun-fact">{question.funFact}</p>}
      <div className="row">
        {onMarkRight && !isCorrect && <Button onClick={onMarkRight}>I was right</Button>}
        <Button variant="primary" onClick={onNext}>
          {nextLabel}
        </Button>
      </div>
    </section>
  );
}
