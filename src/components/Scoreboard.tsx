// Scoreboard.tsx
// The list of players and their points, used by the host window and the TV window.
// The host version keeps player order and has +1 / −1 buttons; the TV version is sorted and large.
// Each score is keyed by its value, so a change re-creates it and replays the .score-bump animation.

import type { PlayerScore } from "../data/types.ts";
import { Button } from "./Button.tsx";

// Shows every player's points; on the host, with buttons to change them.
export function Scoreboard(props: {
  scores: readonly PlayerScore[];
  variant: "host" | "tv";
  onChangeScore?: (playerName: string, delta: 1 | -1) => void;
}) {
  const { variant, onChangeScore } = props;
  const scores = [...props.scores];
  if (variant === "tv") {
    // Stable sort: tied players keep their order.
    scores.sort((first, second) => second.score - first.score);
  }
  const topScore = Math.max(0, ...scores.map((entry) => entry.score));
  const listClass = variant === "tv" ? "scoreboard tv-scoreboard" : "scoreboard";

  return (
    <ol className={listClass} aria-label="Scores">
      {scores.map((entry) => {
        const isLeader = entry.score > 0 && entry.score === topScore;
        return (
          <li key={entry.name} className="scoreboard-row">
            <span className={isLeader ? "scoreboard-name scoreboard-leader" : "scoreboard-name"}>
              {entry.name}
            </span>
            <span className="row">
              {onChangeScore && variant === "host" && (
                <Button
                  aria-label={`Take a point from ${entry.name}`}
                  onClick={() => onChangeScore(entry.name, -1)}
                >
                  −1
                </Button>
              )}
              <span key={entry.score} className="scoreboard-score score-bump">
                {entry.score}
              </span>
              {onChangeScore && variant === "host" && (
                <Button
                  aria-label={`Add a point to ${entry.name}`}
                  onClick={() => onChangeScore(entry.name, 1)}
                >
                  +1
                </Button>
              )}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
