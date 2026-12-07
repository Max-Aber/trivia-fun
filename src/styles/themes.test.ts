// themes.test.ts
// Checks themes.css: exactly the six named themes exist, and every theme's colours are readable
// (WCAG AA contrast of at least 4.5:1). Contrast is computed here by hand from the hex values.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { THEME_NAMES } from "../data/validateSaved.ts";

// WCAG AA minimum contrast for normal-size text.
const MIN_CONTRAST = 4.5;

// Pairs of [foreground, background] variables that must be readable together.
const CHECKED_PAIRS = [
  ["--color-text", "--color-bg"],
  ["--color-muted", "--color-bg"],
  ["--color-accent", "--color-bg"],
  ["--color-correct", "--color-bg"],
  ["--color-wrong", "--color-bg"],
  ["--color-text", "--color-surface"],
] as const;

const css = readFileSync(new URL("./themes.css", import.meta.url), "utf8");

// Reads every [data-theme="..."] block into a map of theme name -> variable -> hex colour.
function parseThemes(text: string): Map<string, Map<string, string>> {
  const themes = new Map<string, Map<string, string>>();
  for (const block of text.matchAll(/\[data-theme="([^"]+)"\]\s*\{([^}]*)\}/g)) {
    const variables = new Map<string, string>();
    for (const line of (block[2] ?? "").matchAll(/(--[\w-]+):\s*(#[0-9a-fA-F]{6})/g)) {
      variables.set(line[1] ?? "", line[2] ?? "");
    }
    themes.set(block[1] ?? "", variables);
  }
  return themes;
}

// Relative luminance of a #rrggbb colour, as defined by WCAG 2.
function luminance(hex: string): number {
  const channels = [1, 3, 5].map((start) => {
    const value = parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  const [red = 0, green = 0, blue = 0] = channels;
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

// WCAG contrast ratio between two colours (1 to 21).
function contrast(first: string, second: string): number {
  const lighter = Math.max(luminance(first), luminance(second));
  const darker = Math.min(luminance(first), luminance(second));
  return (lighter + 0.05) / (darker + 0.05);
}

const themes = parseThemes(css);

describe("themes.css", () => {
  it("defines exactly the six theme names", () => {
    expect([...themes.keys()].sort()).toEqual([...THEME_NAMES].sort());
  });

  for (const [themeName, variables] of themes) {
    for (const [foreground, background] of CHECKED_PAIRS) {
      it(`${themeName}: ${foreground} on ${background} is readable`, () => {
        const foregroundHex = variables.get(foreground);
        const backgroundHex = variables.get(background);
        expect(foregroundHex).toBeDefined();
        expect(backgroundHex).toBeDefined();
        const ratio = contrast(foregroundHex ?? "", backgroundHex ?? "");
        expect(ratio).toBeGreaterThanOrEqual(MIN_CONTRAST);
      });
    }
  }
});
