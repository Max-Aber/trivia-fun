// HostPlay.tsx
// The running Game Master game on the host window (the end screen is HostFinished.tsx).
// It saves the game after every change and keeps the TV window in sync over the TV channel.
// Skip and Next question do the same thing (show a new question); only their labels and keys differ.

import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { Button } from "../components/Button.tsx";
import { ConfirmBox } from "../components/ConfirmBox.tsx";
import { HostFinished } from "./HostFinished.tsx";
import { HostQuestionArea } from "./HostQuestionArea.tsx";
import { Scoreboard } from "../components/Scoreboard.tsx";
import type { HostGameState } from "../data/types.ts";
import { computeScores, hostGameReducer } from "../game/hostGame.ts";
import { useHostQuestions } from "../hooks/useHostQuestions.ts";
import { useKeyboard } from "../hooks/useKeyboard.ts";
import { playSound } from "../sound/sounds.ts";
import { clearHostGame, saveHostGame } from "../storage/storage.ts";
import { openTvChannel, type TvChannel } from "../sync/tvChannel.ts";
import { buildTvView, type TvView } from "../sync/tvMessages.ts";

// Runs one game from the given state until someone wins or the host ends it.
export function HostPlay(props: { initialGame: HostGameState; onNewGame: () => void }) {
  const [game, dispatch] = useReducer(hostGameReducer, props.initialGame);
  const [isQuitOpen, setIsQuitOpen] = useState(false);
  const { supply, hasRepeats, showNext } = useHostQuestions(game, dispatch);
  const scores = computeScores(game);
  // Memoised so the TV is only messaged when something it shows actually changed.
  const tvView = useMemo(
    () => buildTvView(game, game.currentQuestion, computeScores(game)),
    [game],
  );

  // Save after every change; a finished game is cleared so it is not offered for resume.
  useEffect(() => {
    if (game.hasEnded) {
      clearHostGame();
    } else {
      saveHostGame(game);
    }
  }, [game]);

  useTvSync(tvView);

  function handleChangeScore(playerName: string, delta: 1 | -1) {
    const next = hostGameReducer(game, { type: "changeScore", playerName, delta });
    if (next.hasEnded && !game.hasEnded) {
      playSound("win");
    }
    dispatch({ type: "changeScore", playerName, delta });
  }

  // Next question and Skip, from a button or a key.
  function handleNext() {
    if (!game.hasEnded) {
      showNext();
    }
  }

  function handleConfirmEnd() {
    setIsQuitOpen(false);
    dispatch({ type: "endGame" });
  }

  useKeyboard(
    {
      r: () => dispatch({ type: "reveal" }),
      c: () => dispatch({ type: "showChoices" }),
      s: handleNext,
      n: handleNext,
      "mod+z": () => dispatch({ type: "undo" }),
      Escape: () => setIsQuitOpen(true),
    },
    !isQuitOpen && !game.hasEnded,
  );

  if (game.hasEnded) {
    return <HostFinished game={game} onNewGame={props.onNewGame} />;
  }

  return (
    <main className="screen fade-in">
      <header className="screen-header">
        <h1 className="screen-title">Question {game.questionsAsked}</h1>
        <span className="muted">First to {game.targetPoints} points</span>
      </header>
      {hasRepeats && <p className="note">Running low on new questions, so this one repeats.</p>}
      <HostQuestionArea
        supply={supply}
        question={game.currentQuestion}
        options={game.currentOptions}
        onRetry={showNext}
      />
      <div className="row">
        <Button variant="primary" onClick={() => dispatch({ type: "reveal" })}>
          Reveal (R)
        </Button>
        <Button
          disabled={game.areChoicesOnTv || game.currentQuestion === null}
          onClick={() => dispatch({ type: "showChoices" })}
        >
          {game.areChoicesOnTv ? "Choices on TV" : "Show choices (C)"}
        </Button>
        <Button onClick={handleNext}>Skip (S)</Button>
        <Button onClick={handleNext}>Next question (N)</Button>
      </div>
      <Scoreboard scores={scores} variant="host" onChangeScore={handleChangeScore} />
      <div className="row">
        <Button
          variant="ghost"
          disabled={game.scoreChanges.length === 0}
          onClick={() => dispatch({ type: "undo" })}
        >
          Undo last score change (Ctrl+Z)
        </Button>
        <Button variant="ghost" onClick={() => setIsQuitOpen(true)}>
          End game
        </Button>
      </div>
      <ConfirmBox
        isOpen={isQuitOpen}
        title="Quit game?"
        message="The game ends now and the final standings are shown."
        confirmLabel="End game"
        onConfirm={handleConfirmEnd}
        onCancel={() => setIsQuitOpen(false)}
      />
    </main>
  );
}

// Keeps the TV window up to date: sends every new view, answers tvHello, and says goodbye.
function useTvSync(view: TvView) {
  const viewRef = useRef(view);
  const channelRef = useRef<TvChannel | null>(null);

  // One channel per mount. Declared before the send effect so it is open when that runs.
  useEffect(() => {
    const channel = openTvChannel((message) => {
      if (message.type === "tvHello") {
        channel.send({ type: "tvState", view: viewRef.current });
      }
    });
    channelRef.current = channel;
    function handlePageHide() {
      channel.send({ type: "tvState", view: null });
    }
    window.addEventListener("pagehide", handlePageHide);
    return () => {
      window.removeEventListener("pagehide", handlePageHide);
      // Leaving the host screen also means the TV should wait for a host again.
      channel.send({ type: "tvState", view: null });
      channel.close();
      channelRef.current = null;
    };
  }, []);

  useEffect(() => {
    viewRef.current = view;
    channelRef.current?.send({ type: "tvState", view });
  }, [view]);
}
