// categories.ts
// The 10 question categories of The Trivia API, in the order the pickers show them.
// The id is the name the API uses; the name is what players see.

import type { CategoryId } from "./types.ts";

// A category as shown in the pickers.
export interface Category {
  id: CategoryId;
  name: string;
  emoji: string;
}

// Every category, in display order.
export const CATEGORIES: readonly Category[] = [
  { id: "general_knowledge", name: "General Knowledge", emoji: "💡" },
  { id: "science", name: "Science", emoji: "🔬" },
  { id: "history", name: "History", emoji: "🏛️" },
  { id: "geography", name: "Geography", emoji: "🌍" },
  { id: "film_and_tv", name: "Film & TV", emoji: "🎬" },
  { id: "music", name: "Music", emoji: "🎵" },
  { id: "arts_and_literature", name: "Arts & Literature", emoji: "📚" },
  { id: "sport_and_leisure", name: "Sport & Leisure", emoji: "⚽" },
  { id: "food_and_drink", name: "Food & Drink", emoji: "🍕" },
  { id: "society_and_culture", name: "Society & Culture", emoji: "🗳️" },
];

// Every category id, in display order.
export const CATEGORY_IDS: readonly CategoryId[] = CATEGORIES.map((category) => category.id);

// Finds a category by the API's name for it.
export function findCategory(id: string): Category | undefined {
  return CATEGORIES.find((category) => category.id === id);
}

// Finds a category by its full name, for example "Science".
export function findCategoryByName(name: string): Category | undefined {
  return CATEGORIES.find((category) => category.name === name);
}
