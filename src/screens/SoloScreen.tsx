// SoloScreen.tsx
// The Individual mode at #/solo: setup → loading → play → summary.
// It loads and picks the questions (skipping ones already played) and saves personal bests;
// the game itself is played by SoloPlay.

import { useState } from "react";
import { Button } from "../components/Button.tsx";
import { loadQuestions } from "../data/loadQuestions.ts";
import type { PersonalBest, Question, ShownQuestion } from "../data/types.ts";
import { pickQuestions } from "../game/pickQuestions.ts";
import { showQuestion } from "../game/random.ts";
import { summariseSoloGame, type SoloGameState, type SoloSummary } from "../game/soloGame.ts";
import { isNewPersonalBest, personalBestKey } from "../game/stats.ts";
import { playSound } from "../sound/sounds.ts";
import {
  addPlayedIds,
  loadPersonalBests,
  loadPlayedIds,
  savePersonalBest,
  savePlayedIds,
} from "../storage/storage.ts";
import { DEFAULT_SOLO_CHOICES, SoloSetup, type SoloChoices } from "./SoloSetup.tsx";
import { SoloPlay } from "./SoloPlay.tsx";
import { SoloSummary as SoloSummaryScreen } from "./SoloSummary.tsx";

// Which part of the mode is on screen, with what that part needs.
type Stage =
  | { name: "setup"; message: string | null }
  | { name: "loading" }
  | { name: "error"; message: string }
  | { name: "playing"; questions: ShownQuestion[]; notes: string[] }
  | {
      name: "summary";
      summary: SoloSummary;
      isNewBest: boolean;
      previousBest: PersonalBest | undefined;
    };

// Picks the questions for a game from the loaded ones, updating the played history.
function prepareGame(loaded: Question[], choices: SoloChoices) {
  const playedIds = loadPlayedIds();
  const result = pickQuestions({
    questions: loaded,
    difficulties: choices.difficulties,
    count: choices.questionCount,
    playedIds: new Set(playedIds),
    random: Math.random,
  });
  const notes: string[] = [];
  if (result.questions.length > 0 && result.matchingCount < choices.questionCount) {
    notes.push(`Only ${result.matchingCount} questions match. Playing ${result.matchingCount}.`);
  }
  if (result.resetCategoryNames.length > 0) {
    const forget = new Set(result.idsToForget);
    savePlayedIds(playedIds.filter((id) => !forget.has(id)));
    notes.push(
      `You've seen almost everything in ${result.resetCategoryNames.join(", ")}. Starting fresh!`,
    );
  }
  addPlayedIds(result.questions.map((question) => question.id));
  const questions = result.questions.map((question) => showQuestion(question, Math.random));
  return { questions, notes };
}

// The Individual mode.
export function SoloScreen() {
  const [choices, setChoices] = useState<SoloChoices>(DEFAULT_SOLO_CHOICES);
  const [stage, setStage] = useState<Stage>({ name: "setup", message: null });
  const settings = {
    secondsPerQuestion: choices.secondsPerQuestion,
    answerType: choices.answerType,
  };

  async function startGame() {
    setStage({ name: "loading" });
    try {
      const loaded = await loadQuestions(choices.categories);
      const game = prepareGame(loaded, choices);
      if (game.questions.length === 0) {
        const message = "No questions match these choices. Try more categories or difficulties.";
        setStage({ name: "setup", message });
        return;
      }
      setStage({ name: "playing", ...game });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not load the questions.";
      setStage({ name: "error", message });
    }
  }

  // Compares with the saved best for this answer type and length, and saves a new one.
  function finishGame(game: SoloGameState) {
    const summary = summariseSoloGame(game);
    const key = personalBestKey(choices.answerType, summary.total);
    const previousBest = loadPersonalBests()[key];
    const result = { score: summary.score, totalTimeMs: summary.totalTimeMs };
    const isNewBest = isNewPersonalBest(result, previousBest);
    if (isNewBest) {
      savePersonalBest(key, result);
      playSound("win");
    }
    setStage({ name: "summary", summary, isNewBest, previousBest });
  }

  const backToSetup = () => setStage({ name: "setup", message: null });

  switch (stage.name) {
    case "setup":
      return (
        <SoloSetup
          choices={choices}
          message={stage.message}
          onChange={setChoices}
          onStart={() => void startGame()}
        />
      );
    case "loading":
      return (
        <main className="screen">
          <p className="muted" role="status">
            Loading questions…
          </p>
        </main>
      );
    case "error":
      return (
        <main className="screen">
          <p className="error-message" role="alert">
            {stage.message}
          </p>
          <div className="row">
            <Button variant="primary" onClick={() => void startGame()}>
              Try again
            </Button>
            <Button onClick={backToSetup}>Change settings</Button>
          </div>
        </main>
      );
    case "playing":
      return (
        <SoloPlay
          questions={stage.questions}
          settings={settings}
          notes={stage.notes}
          onFinish={finishGame}
          onQuit={backToSetup}
        />
      );
    case "summary":
      return (
        <SoloSummaryScreen
          summary={stage.summary}
          isNewBest={stage.isNewBest}
          previousBest={stage.previousBest}
          onPlayAgain={() => void startGame()}
          onChangeSettings={backToSetup}
        />
      );
  }
}
