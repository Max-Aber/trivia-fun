// HostScreen.tsx
// The Game Master screen (#/host). Chooses between three steps: the "Resume game?" prompt
// (when an unfinished game was saved), the setup form, and the running game.
// The real work is in HostSetup.tsx and HostPlay.tsx.

import { useState } from "react";
import { Button } from "../components/Button.tsx";
import type { HostGameState } from "../data/types.ts";
import { createHostGame } from "../game/hostGame.ts";
import { clearHostGame, loadHostGame } from "../storage/storage.ts";
import { HostPlay } from "./HostPlay.tsx";
import { HostSetup } from "./HostSetup.tsx";

// Which step of Game Master is on screen.
type HostStep =
  | { kind: "resumePrompt"; savedGame: HostGameState }
  | { kind: "setup" }
  | { kind: "play"; game: HostGameState };

// Starts with the resume prompt if a saved game is unfinished, otherwise with setup.
function firstStep(): HostStep {
  const savedGame = loadHostGame();
  if (savedGame !== null && !savedGame.hasEnded) {
    return { kind: "resumePrompt", savedGame };
  }
  return { kind: "setup" };
}

// The Game Master mode on the host's window.
export function HostScreen() {
  const [step, setStep] = useState<HostStep>(firstStep);

  if (step.kind === "resumePrompt") {
    return (
      <main className="screen fade-in">
        <h1 className="screen-title">Resume your game?</h1>
        <p className="muted">
          A game with {step.savedGame.players.join(", ")} is still in progress.
        </p>
        <div className="row">
          <Button
            onClick={() => {
              clearHostGame();
              setStep({ kind: "setup" });
            }}
          >
            New game
          </Button>
          <Button variant="primary" onClick={() => setStep({ kind: "play", game: step.savedGame })}>
            Resume game
          </Button>
        </div>
      </main>
    );
  }
  if (step.kind === "setup") {
    return (
      <HostSetup onStart={(setup) => setStep({ kind: "play", game: createHostGame(setup) })} />
    );
  }
  return <HostPlay initialGame={step.game} onNewGame={() => setStep({ kind: "setup" })} />;
}
