// categories.ts
// The 20 question categories, in the order the pickers show them.
// The prefix is both the start of every question ID and the name of the category's file.

import type { CategoryPrefix } from "./types.ts";

// A category as shown in the pickers.
export interface Category {
  prefix: CategoryPrefix;
  name: string;
  emoji: string;
}

// Every category, in display order.
export const CATEGORIES: readonly Category[] = [
  { prefix: "gen", name: "General Knowledge", emoji: "💡" },
  { prefix: "sci", name: "Science", emoji: "🔬" },
  { prefix: "nat", name: "Nature & Animals", emoji: "🦊" },
  { prefix: "bod", name: "Human Body & Health", emoji: "🫀" },
  { prefix: "his", name: "History", emoji: "🏛️" },
  { prefix: "geo", name: "Geography", emoji: "🌍" },
  { prefix: "mov", name: "Movies", emoji: "🎬" },
  { prefix: "tv", name: "TV Shows", emoji: "📺" },
  { prefix: "mus", name: "Music", emoji: "🎵" },
  { prefix: "lit", name: "Books & Literature", emoji: "📚" },
  { prefix: "art", name: "Art & Architecture", emoji: "🎨" },
  { prefix: "spo", name: "Sports", emoji: "⚽" },
  { prefix: "vid", name: "Video Games", emoji: "🎮" },
  { prefix: "tec", name: "Technology & Internet", emoji: "💻" },
  { prefix: "foo", name: "Food & Drink", emoji: "🍕" },
  { prefix: "lan", name: "Language & Words", emoji: "🔤" },
  { prefix: "myt", name: "Mythology & Religion", emoji: "⚡" },
  { prefix: "pol", name: "Politics & World Leaders", emoji: "🗳️" },
  { prefix: "pop", name: "Pop Culture & Celebrities", emoji: "⭐" },
  { prefix: "mat", name: "Math & Logic", emoji: "🧮" },
];

// Every category prefix, in display order.
export const CATEGORY_PREFIXES: readonly CategoryPrefix[] = CATEGORIES.map(
  (category) => category.prefix,
);

// Finds a category by its prefix (the prefix list above is complete, so a valid prefix always matches).
export function findCategory(prefix: string): Category | undefined {
  return CATEGORIES.find((category) => category.prefix === prefix);
}

// Finds a category by its full name, for example "Science".
export function findCategoryByName(name: string): Category | undefined {
  return CATEGORIES.find((category) => category.name === name);
}
