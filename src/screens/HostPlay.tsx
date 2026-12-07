// HostPlay.tsx
// The running Game Master game on the host window, and the winner screen at the end.
// It saves the game after every change and keeps the TV window in sync over the TV channel.
// Skip and Next question do the same thing (show a new question); only their labels and keys differ.

import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { Button } from "../components/Button.tsx";
import { ConfirmBox } from "../components/ConfirmBox.tsx";
import { Scoreboard } from "../components/Scoreboard.tsx";
import { QuestionLoadError, loadQuestions } from "../data/loadQuestions.ts";
import type { HostGameState, Question } from "../data/types.ts";
import { computeScores, findWinner, hostGameReducer } from "../game/hostGame.ts";
import { pickQuestions } from "../game/pickQuestions.ts";
import { showQuestion } from "../game/random.ts";
import { useKeyboard } from "../hooks/useKeyboard.ts";
import { playSound } from "../sound/sounds.ts";
import {
  addPlayedIds,
  clearHostGame,
  loadPlayedIds,
  saveHostGame,
  savePlayedIds,
} from "../storage/storage.ts";
import { openTvChannel, type TvChannel } from "../sync/tvChannel.ts";
import { buildTvView, type TvView } from "../sync/tvMessages.ts";

// Where the question download stands.
type LoadState =
  | { status: "loading" }
  | { status: "failed"; message: string }
  | { status: "ready"; questions: Question[] };

// Runs one game from the given state until someone wins or the host ends it.
export function HostPlay(props: { initialGame: HostGameState; onNewGame: () => void }) {
  const [game, dispatch] = useReducer(hostGameReducer, props.initialGame);
  const [loadState, setLoadState] = useState<LoadState>({ status: "loading" });
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [freshNote, setFreshNote] = useState("");
  const [hasNoMatch, setHasNoMatch] = useState(false);
  const [isQuitOpen, setIsQuitOpen] = useState(false);

  const questions = loadState.status === "ready" ? loadState.questions : [];
  const currentQuestion = questions.find((each) => each.id === game.currentQuestionId) ?? null;
  const scores = computeScores(game);
  // Memoised so the TV is only messaged when something it shows actually changed.
  const tvView = useMemo(
    () => buildTvView(game, currentQuestion, computeScores(game)),
    [game, currentQuestion],
  );

  // Picks an unplayed question that fits the filters and puts it on screen.
  function showNextQuestion(allQuestions: readonly Question[]) {
    const playedIds = loadPlayedIds();
    const result = pickQuestions({
      questions: allQuestions,
      difficulties: game.difficulties,
      count: 1,
      playedIds: new Set(playedIds),
      random: Math.random,
    });
    if (result.idsToForget.length > 0) {
      savePlayedIds(playedIds.filter((id) => !result.idsToForget.includes(id)));
      setFreshNote(
        `Starting fresh! Questions repeat from ${result.resetCategoryNames.join(", ")}.`,
      );
    }
    const picked = result.questions[0];
    if (picked === undefined) {
      setHasNoMatch(true);
      return;
    }
    const shown = showQuestion(picked, Math.random);
    addPlayedIds([picked.id]);
    dispatch({ type: "showQuestion", questionId: picked.id, options: shown.options });
  }

  // Shows a first question, unless the resumed game's saved question is among the loaded ones.
  function showFirstQuestionIfNeeded(loaded: readonly Question[]) {
    const isOnScreen = loaded.some((each) => each.id === game.currentQuestionId);
    if (!isOnScreen && !game.hasEnded) {
      showNextQuestion(loaded);
    }
  }

  // Kept in a ref so the download below always calls the newest version.
  const showFirstRef = useRef(showFirstQuestionIfNeeded);
  useEffect(() => {
    showFirstRef.current = showFirstQuestionIfNeeded;
  });

  // Download the questions on start and on every "Try again". Categories never change mid-game.
  const categories = game.categories;
  useEffect(() => {
    let isCancelled = false;
    loadQuestions(categories)
      .then((loaded) => {
        if (isCancelled) {
          return;
        }
        setLoadState({ status: "ready", questions: loaded });
        showFirstRef.current(loaded);
      })
      .catch((error: unknown) => {
        if (isCancelled) {
          return;
        }
        const message =
          error instanceof QuestionLoadError ? error.message : "Could not load the questions.";
        setLoadState({ status: "failed", message });
      });
    return () => {
      isCancelled = true;
    };
  }, [categories, loadAttempt]);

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
    if (loadState.status === "ready" && !game.hasEnded) {
      showNextQuestion(loadState.questions);
    }
  }

  function handleConfirmEnd() {
    setIsQuitOpen(false);
    dispatch({ type: "endGame" });
  }

  useKeyboard(
    {
      r: () => dispatch({ type: "reveal" }),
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
      {freshNote && <p className="note">{freshNote}</p>}
      <QuestionArea
        loadState={loadState}
        question={currentQuestion}
        options={game.currentOptions}
        hasNoMatch={hasNoMatch}
        onRetry={() => {
          setLoadState({ status: "loading" });
          setLoadAttempt((attempt) => attempt + 1);
        }}
      />
      <div className="row">
        <Button variant="primary" onClick={() => dispatch({ type: "reveal" })}>
          Reveal (R)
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

// The question, answer, options and fun fact, or why they can't be shown.
function QuestionArea(props: {
  loadState: LoadState;
  question: Question | null;
  options: readonly string[];
  hasNoMatch: boolean;
  onRetry: () => void;
}) {
  const { loadState, question } = props;
  if (loadState.status === "failed") {
    return (
      <div className="stack">
        <p className="error-message">{loadState.message}</p>
        <Button onClick={props.onRetry}>Try again</Button>
      </div>
    );
  }
  if (props.hasNoMatch) {
    return <p className="error-message">No questions match these categories and difficulties.</p>;
  }
  if (loadState.status === "loading" || question === null) {
    return <p className="muted">Loading questionsÃ¢â‚¬Â¦</p>;
  }
  return (
    <section className="question-card stack">
      <p className="question-meta">
        {question.category} Ã‚Â· {question.difficulty}
      </p>
      <p className="question-text">{question.question}</p>
      <ol className="options-grid">
        {props.options.map((option) => (
          <li key={option} className={option === question.answer ? "option-correct" : undefined}>
            {option}
          </li>
        ))}
      </ol>
      <p className="answer-reveal">
        Answer: {question.answer}
        {question.acceptedAnswers.length > 0 && ` (also: ${question.acceptedAnswers.join(", ")})`}
      </p>
      <p className="fun-fact">{question.funFact}</p>
    </section>
  );
}

// The end screen: the winner (if any) and the final standings.
function HostFinished(props: { game: HostGameState; onNewGame: () => void }) {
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
          Home
        </a>
      </div>
    </main>
  );
}
