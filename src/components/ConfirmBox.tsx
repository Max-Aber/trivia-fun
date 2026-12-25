// ConfirmBox.tsx
// The in-app "Are you sure?" box, used instead of the browser's confirm().
// Focus starts on Cancel so a stray Enter never confirms something destructive.

import { useEffect, useId, useRef, type KeyboardEvent } from "react";
import { Button } from "./Button.tsx";

// A modal question with a confirm and a cancel button. Escape cancels.
export function ConfirmBox(props: {
  isOpen: boolean;
  title: string;
  message?: string;
  confirmLabel: string;
  cancelLabel?: string;
  // Paints the confirm button bright red, for things that cannot be undone.
  isDangerous?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { isOpen, title, message, confirmLabel, cancelLabel = "Cancel" } = props;
  const { onConfirm, onCancel } = props;
  const titleId = useId();
  const cancelButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (isOpen) {
      cancelButtonRef.current?.focus();
    }
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  // Stops the key here so screen shortcuts (like Escape = quit game) don't also fire.
  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      event.stopPropagation();
      onCancel();
    }
  }

  return (
    <div className="dialog-backdrop">
      <div
        className="dialog fade-in"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={handleKeyDown}
      >
        <h2 id={titleId} className="screen-title">
          {title}
        </h2>
        {message && <p className="muted">{message}</p>}
        <div className="row">
          <Button ref={cancelButtonRef} onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button variant={props.isDangerous ? "danger" : "primary"} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
