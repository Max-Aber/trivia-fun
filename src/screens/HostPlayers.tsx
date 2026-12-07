// HostPlayers.tsx
// The Game Master player list: add, rename and remove players before the game starts.
// Every name goes through checkPlayerName; the input's maxLength is only a convenience.

import { useState, type FormEvent } from "react";
import { Button } from "../components/Button.tsx";
import { MAX_PLAYER_NAME_LENGTH, MAX_PLAYERS, checkPlayerName } from "../data/validate.ts";

// The player list with add, rename and remove.
export function PlayerEditor(props: { players: string[]; onChange: (players: string[]) => void }) {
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
