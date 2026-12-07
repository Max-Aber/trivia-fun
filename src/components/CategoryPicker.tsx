// CategoryPicker.tsx
// Chips for choosing categories: "Everything" plus one chip per category.
// Pressed chips are marked with aria-pressed, which the CSS also uses for the look.

import { CATEGORIES, CATEGORY_PREFIXES } from "../data/categories.ts";
import type { CategoryPrefix } from "../data/types.ts";

// Lets the player pick any mix of the 20 categories, or all of them at once.
export function CategoryPicker({
  selected,
  onChange,
}: {
  selected: readonly CategoryPrefix[];
  onChange: (selected: CategoryPrefix[]) => void;
}) {
  const isEverything = CATEGORY_PREFIXES.every((prefix) => selected.includes(prefix));

  // Keeps the list in display order whatever order the chips were clicked in.
  function toggle(prefix: CategoryPrefix) {
    const isOn = selected.includes(prefix);
    onChange(
      CATEGORY_PREFIXES.filter((each) => (each === prefix ? !isOn : selected.includes(each))),
    );
  }

  return (
    <div className="row" role="group" aria-label="Categories">
      <button
        type="button"
        className="chip"
        aria-pressed={isEverything}
        onClick={() => onChange(isEverything ? [] : [...CATEGORY_PREFIXES])}
      >
        Everything
      </button>
      {CATEGORIES.map((category) => (
        <button
          key={category.prefix}
          type="button"
          className="chip"
          aria-pressed={selected.includes(category.prefix)}
          onClick={() => toggle(category.prefix)}
        >
          <span aria-hidden="true">{category.emoji}</span>
          {category.name}
        </button>
      ))}
    </div>
  );
}
