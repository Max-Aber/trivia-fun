// CategoryPicker.tsx
// Chips for choosing categories: "Everything" plus one chip per category.
// Pressed chips are marked with aria-pressed, which the CSS also uses for the look.

import { CATEGORIES, CATEGORY_IDS } from "../data/categories.ts";
import type { CategoryId } from "../data/types.ts";

// Lets the player pick any mix of the categories, or all of them at once.
export function CategoryPicker({
  selected,
  onChange,
}: {
  selected: readonly CategoryId[];
  onChange: (selected: CategoryId[]) => void;
}) {
  const isEverything = CATEGORY_IDS.every((id) => selected.includes(id));

  // Keeps the list in display order whatever order the chips were clicked in.
  function toggle(id: CategoryId) {
    const isOn = selected.includes(id);
    onChange(CATEGORY_IDS.filter((each) => (each === id ? !isOn : selected.includes(each))));
  }

  return (
    <div className="row" role="group" aria-label="Categories">
      <button
        type="button"
        className="chip"
        aria-pressed={isEverything}
        onClick={() => onChange(isEverything ? [] : [...CATEGORY_IDS])}
      >
        Everything
      </button>
      {CATEGORIES.map((category) => (
        <button
          key={category.id}
          type="button"
          className="chip"
          aria-pressed={selected.includes(category.id)}
          onClick={() => toggle(category.id)}
        >
          <span aria-hidden="true">{category.emoji}</span>
          {category.name}
        </button>
      ))}
    </div>
  );
}
