// DifficultyPicker.tsx
// Chips for choosing any mix of easy, medium and hard.

import { DIFFICULTIES } from "../data/validate.ts";
import type { Difficulty } from "../data/types.ts";

// Lets the player turn each difficulty on or off.
export function DifficultyPicker({
  selected,
  onChange,
}: {
  selected: readonly Difficulty[];
  onChange: (selected: Difficulty[]) => void;
}) {
  // Keeps the list in easy → hard order whatever order the chips were clicked in.
  function toggle(difficulty: Difficulty) {
    const isOn = selected.includes(difficulty);
    onChange(
      DIFFICULTIES.filter((each) => (each === difficulty ? !isOn : selected.includes(each))),
    );
  }

  return (
    <div className="row" role="group" aria-label="Difficulty">
      {DIFFICULTIES.map((difficulty) => (
        <button
          key={difficulty}
          type="button"
          className="chip"
          aria-pressed={selected.includes(difficulty)}
          onClick={() => toggle(difficulty)}
        >
          {difficulty}
        </button>
      ))}
    </div>
  );
}
