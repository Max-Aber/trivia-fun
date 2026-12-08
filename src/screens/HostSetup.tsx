// HostSetup.tsx
// The Game Master setup screen: players, target points, categories, difficulty and the TV toggle.
// The custom target goes through parseTargetPoints, so the input's maxLength is only a
// convenience. The player list lives in HostPlayers.tsx.

import { useState } from "react";
import { Button } from "../components/Button.tsx";
import { CategoryPicker } from "../components/CategoryPicker.tsx";
import { DifficultyPicker } from "../components/DifficultyPicker.tsx";
import { CATEGORY_PREFIXES } from "../data/categories.ts";
import type { CategoryPrefix, Difficulty } from "../data/types.ts";
import {
  DIFFICULTIES,
  MAX_TARGET_POINTS,
  MIN_PLAYERS,
  MIN_TARGET_POINTS,
  parseTargetPoints,
} from "../data/validate.ts";
import type { HostSetup as HostSetupChoices } from "../game/hostGame.ts";
import { PlayerEditor } from "./HostPlayers.tsx";

// The quick target choices; anything else is typed in the custom box.
const TARGET_CHOICES = [5, 10, 15, 20, 30];
const DEFAULT_TARGET = 10;
// "100" is the longest valid custom target.
const TARGET_INPUT_MAX_LENGTH = 3;

// Opens the TV view in its own window. "noopener" keeps the two windows unlinked (sync is by channel).
function openTvWindow() {
  window.open(new URL("#/tv", window.location.href).href, "trivia-fun-tv", "noopener");
}

// The setup form. Calls onStart with the host's choices once everything is valid.
export function HostSetup({ onStart }: { onStart: (setup: HostSetupChoices) => void }) {
  const [players, setPlayers] = useState<string[]>([]);
  const [targetText, setTargetText] = useState(String(DEFAULT_TARGET));
  const [categories, setCategories] = useState<CategoryPrefix[]>([...CATEGORY_PREFIXES]);
  const [difficulties, setDifficulties] = useState<Difficulty[]>([...DIFFICULTIES]);
  const [showOptionsOnTv, setShowOptionsOnTv] = useState(false);

  const targetPoints = parseTargetPoints(targetText);
  const hasEnoughPlayers = players.length >= MIN_PLAYERS;
  const canStart =
    hasEnoughPlayers && targetPoints !== null && categories.length > 0 && difficulties.length > 0;

  function handleStart() {
    if (canStart) {
      onStart({ players, targetPoints, showOptionsOnTv, categories, difficulties });
    }
  }

  return (
    <main className="screen fade-in">
      <header className="screen-header">
        <h1 className="screen-title">Game Master</h1>
        <a className="link" href="#/">
          ← Home
        </a>
      </header>
      <PlayerEditor players={players} onChange={setPlayers} />
      <TargetPicker targetText={targetText} onChange={setTargetText} />
      <section className="stack" aria-label="Categories">
        <h2 className="field-label">Categories</h2>
        <CategoryPicker selected={categories} onChange={setCategories} />
      </section>
      <section className="stack" aria-label="Difficulty">
        <h2 className="field-label">Difficulty</h2>
        <DifficultyPicker selected={difficulties} onChange={setDifficulties} />
      </section>
      <label className="row">
        <input
          type="checkbox"
          checked={showOptionsOnTv}
          onChange={(event) => setShowOptionsOnTv(event.target.checked)}
        />
        Always show the choices on TV (otherwise press Show choices when the room is stuck)
      </label>
      <div className="row">
        <Button onClick={openTvWindow}>Open TV window</Button>
        <Button variant="primary" disabled={!canStart} onClick={handleStart}>
          Start game
        </Button>
      </div>
      {!hasEnoughPlayers && <p className="note">Add at least {MIN_PLAYERS} players to start.</p>}
    </main>
  );
}

// The target-points chips plus a custom number box.
function TargetPicker(props: { targetText: string; onChange: (targetText: string) => void }) {
  const isValid = parseTargetPoints(props.targetText) !== null;
  return (
    <section className="field" aria-label="Target points">
      <label className="field-label" htmlFor="host-target">
        Points to win
      </label>
      <div className="row">
        {TARGET_CHOICES.map((choice) => (
          <button
            key={choice}
            type="button"
            className="chip"
            aria-pressed={props.targetText.trim() === String(choice)}
            onClick={() => props.onChange(String(choice))}
          >
            {choice}
          </button>
        ))}
        <input
          id="host-target"
          className="text-input"
          inputMode="numeric"
          value={props.targetText}
          maxLength={TARGET_INPUT_MAX_LENGTH}
          onChange={(event) => props.onChange(event.target.value)}
        />
      </div>
      {!isValid && (
        <p className="field-error">
          Choose a whole number from {MIN_TARGET_POINTS} to {MAX_TARGET_POINTS}.
        </p>
      )}
    </section>
  );
}
