// OptionButtons.tsx
// The 4 answer buttons of a multiple-choice question. Keys 1–4 choose too.
// After the reveal, the right option gets "✓" and a wrong pick gets "✗" (never colour alone).

import { useKeyboard } from "../hooks/useKeyboard.ts";

// The keyboard key for each option, in order.
const OPTION_KEYS = ["1", "2", "3", "4"] as const;

// The class and icon an option shows once the answer is known.
function revealLook(option: string, correctAnswer: string | null, chosenOption: string | null) {
  if (correctAnswer === null) {
    return { className: "option-button", icon: "" };
  }
  if (option === correctAnswer) {
    return { className: "option-button option-correct", icon: "✓ " };
  }
  if (option === chosenOption) {
    return { className: "option-button option-wrong", icon: "✗ " };
  }
  return { className: "option-button", icon: "" };
}

// Four option buttons; correctAnswer is null until the answer is revealed.
export function OptionButtons({
  options,
  correctAnswer,
  chosenOption,
  isLocked,
  onChoose,
}: {
  options: string[];
  correctAnswer: string | null;
  chosenOption: string | null;
  isLocked: boolean;
  onChoose: (option: string) => void;
}) {
  // Built from the options so a missing option simply has no shortcut.
  const handlers: Partial<Record<(typeof OPTION_KEYS)[number], () => void>> = {};
  options.forEach((option, index) => {
    const key = OPTION_KEYS[index];
    if (key !== undefined) {
      handlers[key] = () => onChoose(option);
    }
  });
  useKeyboard(handlers, !isLocked);

  return (
    <div className="options-grid">
      {options.map((option, index) => {
        const look = revealLook(option, correctAnswer, chosenOption);
        return (
          <button
            key={option}
            type="button"
            className={look.className}
            disabled={isLocked}
            onClick={() => onChoose(option)}
          >
            <span className="option-key" aria-hidden="true">
              {OPTION_KEYS[index]}
            </span>
            <span>
              {look.icon}
              {option}
            </span>
          </button>
        );
      })}
    </div>
  );
}
