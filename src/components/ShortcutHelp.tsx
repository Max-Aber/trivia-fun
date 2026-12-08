// ShortcutHelp.tsx
// The panel that lists every keyboard shortcut. Opened with "?" or the Home screen button.
// Escape or the Close button closes it.

import { useEffect, useId, useRef, type KeyboardEvent } from "react";
import { Button } from "./Button.tsx";

// Every shortcut shown in the panel: the keys, then what they do.
const SHORTCUTS = [
  ["1 – 4", "Choose an option"],
  ["Enter", "Submit answer / next question"],
  ["Esc", "Quit the game"],
  ["?", "Show this help"],
  ["R", "Host: reveal the answer"],
  ["C", "Host: show the four choices on the TV"],
  ["S", "Host: skip the question"],
  ["N", "Host: next question"],
  ["Ctrl/Cmd + Z", "Host: undo the last score change"],
] as const;

// A modal list of keyboard shortcuts.
export function ShortcutHelp({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const titleId = useId();
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (isOpen) {
      closeButtonRef.current?.focus();
    }
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  // Stops the key here so the screen's own Escape shortcut doesn't also fire.
  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      event.stopPropagation();
      onClose();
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
          Keyboard shortcuts
        </h2>
        <dl className="shortcut-list">
          {SHORTCUTS.map(([keys, action]) => (
            <div key={keys}>
              <dt>
                <kbd>{keys}</kbd>
              </dt>
              <dd>{action}</dd>
            </div>
          ))}
        </dl>
        <Button ref={closeButtonRef} variant="primary" onClick={onClose}>
          Close
        </Button>
      </div>
    </div>
  );
}
