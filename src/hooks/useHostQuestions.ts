// useHostQuestions.ts
// Supplies the Game Master screen with questions. It keeps a batch from the API so "Next" is
// usually instant, and fetches a new batch when the unseen ones run out.

import { useEffect, useRef, useState } from "react";
import { describeLoadError, loadApiQuestions } from "../data/loadQuestions.ts";
import type { HostGameState, Question } from "../data/types.ts";
import type { HostAction } from "../game/hostGame.ts";
import { pickQuestions } from "../game/pickQuestions.ts";
import { showQuestion } from "../game/random.ts";
import { addPlayedIds, loadPlayedIds } from "../storage/storage.ts";

// What the screen needs to know about the question download.
export type SupplyState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "noMatch" }
  | { status: "failed"; message: string };

// Returns the download state and showNext, which puts a new question on screen.
export function useHostQuestions(game: HostGameState, dispatch: (action: HostAction) => void) {
  const [supply, setSupply] = useState<SupplyState>({ status: "idle" });
  const [hasRepeats, setHasRepeats] = useState(false);
  const batchRef = useRef<Question[]>([]);
  // Stops a second key press from starting a second download.
  const isBusyRef = useRef(false);

  // Downloads a new batch when nothing unseen is left in the current one.
  async function refillBatch(playedIds: ReadonlySet<string>) {
    const hasUnseen = (questions: readonly Question[]) =>
      questions.some((question) => !playedIds.has(question.id));
    if (!hasUnseen(batchRef.current)) {
      setSupply({ status: "loading" });
      batchRef.current = await loadApiQuestions(game.categories, game.difficulties, hasUnseen);
    }
  }

  async function showNext() {
    if (isBusyRef.current) {
      return;
    }
    isBusyRef.current = true;
    try {
      const playedIds = new Set(loadPlayedIds());
      await refillBatch(playedIds);
      const result = pickQuestions({
        questions: batchRef.current,
        count: 1,
        playedIds,
        random: Math.random,
      });
      const picked = result.questions[0];
      if (picked === undefined) {
        setSupply({ status: "noMatch" });
        return;
      }
      batchRef.current = batchRef.current.filter((each) => each.id !== picked.id);
      addPlayedIds([picked.id]);
      setHasRepeats(result.hasRepeats);
      setSupply({ status: "idle" });
      const { options } = showQuestion(picked, Math.random);
      dispatch({ type: "showQuestion", question: picked, options });
    } catch (error) {
      setSupply({ status: "failed", message: describeLoadError(error) });
    } finally {
      isBusyRef.current = false;
    }
  }

  // A new game needs a first question; a resumed game already has its own.
  const showNextRef = useRef(showNext);
  const needsFirstQuestion = game.currentQuestion === null && !game.hasEnded;
  const needsFirstRef = useRef(needsFirstQuestion);
  useEffect(() => {
    if (needsFirstRef.current) {
      void showNextRef.current();
    }
  }, []);

  return { supply, hasRepeats, showNext: () => void showNext() };
}
