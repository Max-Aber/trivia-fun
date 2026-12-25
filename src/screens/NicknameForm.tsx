// NicknameForm.tsx
// The box where a player picks or changes the nickname other people will see.
// It is never filled in from their Google name or email.

import { useState, type FormEvent } from "react";
import { AccountError } from "../accounts/accountApi.ts";
import { Button } from "../components/Button.tsx";
import { checkNickname, MAX_NICKNAME_LENGTH } from "../data/validate.ts";

// A nickname field with a save button; onSave may throw AccountError (for example "taken").
export function NicknameForm(props: {
  initialName: string;
  saveLabel: string;
  onSave: (nickname: string) => Promise<void>;
}) {
  const [text, setText] = useState(props.initialName);
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const check = checkNickname(text);
    if (!check.isValid) {
      setError(check.message);
      return;
    }
    setError("");
    setIsSaving(true);
    try {
      await props.onSave(check.name);
    } catch (saveError) {
      setError(
        saveError instanceof AccountError ? saveError.message : "Could not save. Try again.",
      );
    }
    setIsSaving(false);
  }

  return (
    <form className="field" onSubmit={handleSubmit}>
      <label className="field-label" htmlFor="nickname">
        Nickname (other players will see it)
      </label>
      <div className="row">
        <input
          id="nickname"
          className="text-input"
          value={text}
          maxLength={MAX_NICKNAME_LENGTH}
          autoComplete="off"
          onChange={(event) => setText(event.target.value)}
        />
        <Button type="submit" disabled={isSaving}>
          {props.saveLabel}
        </Button>
      </div>
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
