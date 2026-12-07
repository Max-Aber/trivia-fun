// TypedAnswer.tsx
// The text box for typed (open-ended) answers, with a Submit button. Enter submits.
// It is a real <form> so Enter works natively; the browser never sends it anywhere
// because the submit event is always cancelled.

import { useId, useState, type FormEvent } from "react";
import { MAX_TYPED_ANSWER_LENGTH, cleanTypedAnswer } from "../data/validate.ts";
import { Button } from "./Button.tsx";

// A labelled answer box that ignores empty answers. Give it a new key per question.
export function TypedAnswer({
  isLocked,
  onSubmit,
}: {
  isLocked: boolean;
  onSubmit: (text: string) => void;
}) {
  const inputId = useId();
  const [text, setText] = useState("");

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    // maxLength on the input is not trusted on its own.
    const answer = cleanTypedAnswer(text).trim();
    if (isLocked || answer === "") {
      return;
    }
    onSubmit(answer);
  }

  return (
    <form className="typed-answer field" onSubmit={handleSubmit}>
      <label className="field-label" htmlFor={inputId}>
        Your answer
      </label>
      <input
        id={inputId}
        className="text-input"
        type="text"
        autoComplete="off"
        autoFocus
        maxLength={MAX_TYPED_ANSWER_LENGTH}
        value={text}
        disabled={isLocked}
        onChange={(event) => setText(event.target.value)}
      />
      <Button type="submit" variant="primary" disabled={isLocked}>
        Submit
      </Button>
    </form>
  );
}
