// Leaderboard.tsx
// The public leaderboard for one day: place, nickname, score, time and streak.
// Used by the Daily Challenge start and result screens.

import { useCallback } from "react";
import { loadLeaderboard } from "../accounts/dailyApi.ts";
import { formatDuration } from "../game/stats.ts";
import { useLoaded } from "../hooks/useLoaded.ts";
import { Button } from "./Button.tsx";

// The top players of a date, with your own row if you are further down.
export function Leaderboard({ dateKey }: { dateKey: string }) {
  const load = useCallback(() => loadLeaderboard(dateKey), [dateKey]);
  const { state, retry } = useLoaded(load);

  return (
    <section className="stack" aria-label="Leaderboard">
      <h2 className="field-label">Leaderboard</h2>
      {state.name === "loading" && <p className="muted">Loading…</p>}
      {state.name === "failed" && (
        <div className="row">
          <span className="field-error">Could not load the leaderboard.</span>
          <Button onClick={retry}>Try again</Button>
        </div>
      )}
      {state.name === "ready" && state.value.length === 0 && (
        <p className="muted">No signed-in players have finished yet.</p>
      )}
      {state.name === "ready" && (
        <ol className="scoreboard">
          {state.value.map((row) => (
            <li key={row.nickname} className="scoreboard-row">
              <span className="scoreboard-name">
                {row.place}. {row.nickname}
                {row.isYou && " (you)"}
              </span>
              <span>
                {row.score}/10 · {formatDuration(row.totalTimeMs)} · streak {row.streak}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
