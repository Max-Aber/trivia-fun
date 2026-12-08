// useKeyboard.ts
// Lets a screen react to keyboard shortcuts (1–4, Enter, Escape, ?, r, s, n, Ctrl/Cmd+Z).
// Shortcuts are ignored while the player is typing in a text box, except Enter (to submit).

import { useEffect, useRef } from "react";

// The keys a screen can listen for; "mod+z" means Ctrl+Z or Cmd+Z.
type KeyHandlers = Partial<
  Record<
    "1" | "2" | "3" | "4" | "Enter" | "Escape" | "?" | "r" | "c" | "s" | "n" | "mod+z",
    () => void
  >
>;

// The plain (no Ctrl/Cmd) keys that can be shortcuts.
const PLAIN_KEYS: (keyof KeyHandlers)[] = [
  "1",
  "2",
  "3",
  "4",
  "Enter",
  "Escape",
  "?",
  "r",
  "c",
  "s",
  "n",
];

// True when the key press happened inside something the user types into.
function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tagName = target.tagName;
  if (tagName === "INPUT" || tagName === "TEXTAREA" || tagName === "SELECT") {
    return true;
  }
  return target.isContentEditable;
}

// Turns a key press into one of the KeyHandlers names, or null if it is not a shortcut.
function shortcutName(event: KeyboardEvent): keyof KeyHandlers | null {
  const isModifierHeld = event.ctrlKey || event.metaKey;
  if (isModifierHeld && !event.shiftKey && event.key.toLowerCase() === "z") {
    return "mod+z";
  }
  if (isModifierHeld || event.altKey) {
    return null;
  }
  // Letters match in either case (Caps Lock, Shift).
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  for (const plainKey of PLAIN_KEYS) {
    if (plainKey === key) {
      return plainKey;
    }
  }
  return null;
}

// Calls the matching handler when a shortcut key is pressed, while isEnabled is true.
export function useKeyboard(handlers: KeyHandlers, isEnabled = true): void {
  // Kept in a ref so the window listener always sees the newest handlers without re-subscribing.
  const handlersRef = useRef(handlers);
  useEffect(() => {
    handlersRef.current = handlers;
  });

  useEffect(() => {
    if (!isEnabled) {
      return;
    }
    function handleKeyDown(event: KeyboardEvent) {
      // Holding a key down must not answer or skip several questions.
      if (event.repeat) {
        return;
      }
      const name = shortcutName(event);
      if (name === null || (name !== "Enter" && isTypingTarget(event.target))) {
        return;
      }
      const handler = handlersRef.current[name];
      if (handler) {
        event.preventDefault();
        handler();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isEnabled]);
}
