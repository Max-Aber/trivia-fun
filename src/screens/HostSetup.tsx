// HostSetup.tsx
// The Game Master setup screen: players, target points, categories, difficulty and the TV toggle.
// Every name goes through checkPlayerName and the custom target through parseTargetPoints,
// so the maxLength on the inputs is only a convenience, never the real check.

import { useState, type FormEvent } from "react";
import { Button } from "../components/Button.tsx";
import { CATEGORIES, CATEGORY_PREFIXES } from "../data/categories.ts";
import type { CategoryPrefix, Difficulty } from "../data/types.ts";
import {
  DIFFICULTIES,
  MAX_PLAYER_NAME_LENGTH,
  MAX_PLAYERS,
  MAX_TARGET_POINTS,
  MIN_PLAYERS,
  MIN_TARGET_POINTS,
  checkPlayerName,
  parseTargetPoints,
} from "../data/validate.ts";
import type { HostSetup as HostSetupChoices } from "../game/hostGame.ts";

// The quick target choices; anything else is typed in the custom box.
const TARGET_CHOICES = [5, 10, 15, 20, 30];
const DEFAULT_TARGET = 10;
// "100" is the longest valid custom target.
const TARGET_INPUT_MAX_LENGTH = 3;

// Opens the TV view in its own window. "noopener" keeps the two windows unlinked (sync is by channel).
function openTvWindow() {
  window.open(new URL("#/tv", window.location.href).href, "trivia-fun-tv", "noopener");
}

// Adds the item if missing, removes it if present, keeping the order of allItems.
function toggleItem<T>(allItems: readonly T[], selected: readonly T[], item: T): T[] {
  const isSelected = selected.includes(item);
  return allItems.filter((each) => (each === item ? !isSelected : selected.includes(each)));
}

// Replaced by CategoryPicker/DifficultyPicker at merge time.
function TemporaryCategoryPicker(props: {
  selected: readonly CategoryPrefix[];
  onChange: (selected: CategoryPrefix[]) => void;
}) {
  return (
    <div className="row" role="group" aria-label="Categories">
      {CATEGORIES.map((category) => (
        <button
          key={category.prefix}
          type="button"
          className="chip"
          aria-pressed={props.selected.includes(category.prefix)}
          onClick={() =>
            props.onChange(toggleItem(CATEGORY_PREFIXES, props.selected, category.prefix))
          }
        >
          {category.emoji} {category.name}
        </button>
      ))}
    </div>
  );
}

// Replaced by CategoryPicker/DifficultyPicker at merge time.
function TemporaryDifficultyPicker(props: {
  selected: readonly Difficulty[];
  onChange: (selected: Difficulty[]) => void;
}) {
  return (
    <div className="row" role="group" aria-label="Difficulty">
      {DIFFICULTIES.map((difficulty) => (
        <button
          key={difficulty}
          type="button"
          className="chip"
          aria-pressed={props.selected.includes(difficulty)}
          onClick={() => props.onChange(toggleItem(DIFFICULTIES, props.selected, difficulty))}
        >
          {difficulty}
        </button>
      ))}
    </div>
  );
}

// The setup form. Calls onStart with the host's choices once everything is valid.
export function HostSetup({ onStart }: { onStart: (setup: HostSetupChoices) => void }) {
  const [players, setPlayers] = useState<string[]>([]);
  const [targetText, setTargetText] = useState(String(DEFAULT_TARGET));
  const [categories, setCategories] = useState<CategoryPrefix[]>([...CATEGORY_PREFIXES]);
  const [difficulties, setDifficulties] = useState<Difficulty[]>([...DIFFICULTIES]);
  const [showOptionsOnTv, setShowOptionsOnTv] = useState(true);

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
          Home
        </a>
      </header>
      <PlayerEditor players={players} onChange={setPlayers} />
      <TargetPicker targetText={targetText} onChange={setTargetText} />
      <section className="stack" aria-label="Categories">
        <h2 className="field-label">Categories</h2>
        <TemporaryCategoryPicker selected={categories} onChange={setCategories} />
      </section>
      <section className="stack" aria-label="Difficulty">
        <h2 className="field-label">Difficulty</h2>
        <TemporaryDifficultyPicker selected={difficulties} onChange={setDifficulties} />
      </section>
      <label className="row">
        <input
          type="checkbox"
          checked={showOptionsOnTv}
          onChange={(event) => setShowOptionsOnTv(event.target.checked)}
        />
        Show options on TV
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

// The player list with add, rename and remove.
function PlayerEditor(props: { players: string[]; onChange: (players: string[]) => void }) {
  const { players, onChange } = props;
  const [nameText, setNameText] = useState("");
  const [error, setError] = useState("");
  const isFull = players.length >= MAX_PLAYERS;

  function handleAdd(event: FormEvent) {
    event.preventDefault();
    const check = checkPlayerName(nameText, players);
    if (!check.isValid) {
      setError(check.message);
      return;
    }
    onChange([...players, check.name]);
    setNameText("");
    setError("");
  }

  // Renames one player; returns the error message, or "" if it worked.
  function rename(oldName: string, rawName: string): string {
    const others = players.filter((name) => name !== oldName);
    const check = checkPlayerName(rawName, others);
    if (!check.isValid) {
      return check.message;
    }
    onChange(players.map((name) => (name === oldName ? check.name : name)));
    return "";
  }

  return (
    <section className="stack" aria-label="Players">
      <form className="field" onSubmit={handleAdd}>
        <label className="field-label" htmlFor="host-player-name">
          Players or teams ({players.length}/{MAX_PLAYERS})
        </label>
        <div className="row">
          <input
            id="host-player-name"
            className="text-input"
            value={nameText}
            maxLength={MAX_PLAYER_NAME_LENGTH}
            disabled={isFull}
            onChange={(event) => setNameText(event.target.value)}
          />
          <Button type="submit" disabled={isFull}>
            Add
          </Button>
        </div>
        {error && <p className="field-error">{error}</p>}
      </form>
      <ul className="scoreboard">
        {players.map((name) => (
          <PlayerRow
            key={name}
            name={name}
            onRename={(rawName) => rename(name, rawName)}
            onRemove={() => onChange(players.filter((each) => each !== name))}
          />
        ))}
      </ul>
    </section>
  );
}

// One player in the setup list, which can switch into a rename box.
function PlayerRow(props: {
  name: string;
  onRename: (rawName: string) => string;
  onRemove: () => void;
}) {
  const [editText, setEditText] = useState<string | null>(null);
  const [error, setError] = useState("");

  function handleSave(event: FormEvent) {
    event.preventDefault();
    const message = props.onRename(editText ?? "");
    setError(message);
    if (message === "") {
      setEditText(null);
    }
  }

  if (editText === null) {
    return (
      <li className="scoreboard-row">
        <span className="scoreboard-name">{props.name}</span>
        <span className="row">
          <Button variant="ghost" onClick={() => setEditText(props.name)}>
            Rename
          </Button>
          <Button variant="ghost" aria-label={`Remove ${props.name}`} onClick={props.onRemove}>
            Remove
          </Button>
        </span>
      </li>
    );
  }
  return (
    <li className="scoreboard-row">
      <form className="field" onSubmit={handleSave}>
        <label className="visually-hidden" htmlFor={`rename-${props.name}`}>
          New name for {props.name}
        </label>
        <div className="row">
          <input
            id={`rename-${props.name}`}
            className="text-input"
            value={editText}
            maxLength={MAX_PLAYER_NAME_LENGTH}
            onChange={(event) => setEditText(event.target.value)}
          />
          <Button type="submit">Save</Button>
          <Button variant="ghost" onClick={() => setEditText(null)}>
            Cancel
          </Button>
        </div>
        {error && <p className="field-error">{error}</p>}
      </form>
    </li>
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
