// HostFinished.tsx
// The Game Master end screen on the host window: the winner (if any) and final standings.
// Used by HostPlay when the game has ended.

import { Button } from "../components/Button.tsx";
import { Scoreboard } from "../components/Scoreboard.tsx";
import type { HostGameState } from "../data/types.ts";
import { computeScores, findWinner } from "../game/hostGame.ts";

// The end screen: the winner (if any) and the final standings.
export function HostFinished(props: { game: HostGameState; onNewGame: () => void }) {
  const winner = findWinner(props.game);
  return (
    <main className="screen fade-in">
      <h1 className="tv-winner">{winner === null ? "Game over" : `${winner} wins!`}</h1>
      <h2 className="field-label">Final standings</h2>
      <Scoreboard scores={computeScores(props.game)} variant="tv" />
      <div className="row">
        <Button variant="primary" onClick={props.onNewGame}>
          New game
        </Button>
        <a className="link" href="#/">
          ← Home
        </a>
      </div>
    </main>
  );
}
