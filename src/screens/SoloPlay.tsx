// SoloPlay.tsx
// Plays one game: shows the current question, the timer, options or a text box, then the result.
// The rules live in soloGameReducer; this screen only shows the state and sends actions.
// Esc opens an in-app "Quit game?" box, which also pauses the timer.

import { useReducer, useState } from "react";
import { AnswerReveal } from "../components/AnswerReveal.tsx";
import { ConfirmBox } from "../components/ConfirmBox.tsx";
import { OptionButtons } from "../components/OptionButtons.tsx";
import { QuestionCard } from "../components/QuestionCard.tsx";
import { TimerBar } from "../components/TimerBar.tsx";
import { TypedAnswer } from "../components/TypedAnswer.tsx";
import type { ShownQuestion } from "../data/types.ts";
import {
  soloGameReducer,
  startSoloGame,
  type SoloAction,
  type SoloGameState,
  type SoloSettings,
} from "../game/soloGame.ts";
import { useCountdown } from "../hooks/useCountdown.ts";
import { useKeyboard } from "../hooks/useKeyboard.ts";
import { playSound } from "../sound/sounds.ts";

// One game from first question to last; onFinish gets the finished game.
export function SoloPlay({
  questions,
  settings,
  notes,
  onFinish,
  onQuit,
}: {
  questions: ShownQuestion[];
  settings: SoloSettings;
  notes: string[];
  onFinish: (game: SoloGameState) => void;
  onQuit: () => void;
}) {
  const [game, dispatch] = useReducer(soloGameReducer, null, () =>
    startSoloGame(questions, settings, Date.now()),
  );
  const [isQuitOpen, setIsQuitOpen] = useState(false);
  const shown = game.questions[game.currentIndex];
  const lastAnswer = game.answers[game.currentIndex];
  const isRevealed = game.phase === "revealed";

  // Sends an answer or time-up and plays the matching sound (the reducer is pure, so this
  // preview gives exactly the state React will store).
  function answerWith(action: SoloAction) {
    const nextGame = soloGameReducer(game, action);
    if (nextGame === game) {
      return;
    }
    playSound(nextGame.answers.at(-1)?.isCorrect ? "correct" : "wrong");
    dispatch(action);
  }

  function goToNext() {
    if (isQuitOpen) {
      return;
    }
    // One action (one timestamp) for both the look-ahead and the real update.
    const nextAction = { type: "next", now: Date.now() } as const;
    const nextGame = soloGameReducer(game, nextAction);
    if (nextGame.phase === "finished") {
      onFinish(nextGame);
      return;
    }
    dispatch(nextAction);
  }

  const timeLeftMs = useCountdown({
    totalSeconds: settings.secondsPerQuestion,
    isRunning: game.phase === "question" && !isQuitOpen,
    resetKey: game.currentIndex,
    onTimeUp: () => answerWith({ type: "timeUp", now: Date.now() }),
    onTick: () => playSound("tick"),
  });
  useKeyboard({ Escape: () => setIsQuitOpen(true) }, !isQuitOpen);

  if (shown === undefined) {
    return null;
  }
  const flashClass = lastAnswer?.isCorrect ? "flash-correct" : "flash-wrong";
  const isLastQuestion = game.currentIndex === game.questions.length - 1;
  const canMarkRight =
    settings.answerType === "typed" && lastAnswer !== undefined && lastAnswer.givenAnswer !== null;

  return (
    <main className="screen fade-in">
      {notes.map((note) => (
        <p key={note} className="note">
          {note}
        </p>
      ))}
      <div className={isRevealed ? flashClass : undefined}>
        <QuestionCard
          question={shown.question}
          questionNumber={game.currentIndex + 1}
          totalQuestions={game.questions.length}
        />
      </div>
      {settings.secondsPerQuestion !== null && timeLeftMs !== null && (
        <TimerBar totalSeconds={settings.secondsPerQuestion} timeLeftMs={timeLeftMs} />
      )}
      {settings.answerType === "choice" ? (
        <OptionButtons
          options={shown.options}
          correctAnswer={isRevealed ? shown.question.answer : null}
          chosenOption={lastAnswer?.givenAnswer ?? null}
          isLocked={game.phase !== "question" || isQuitOpen}
          onChoose={(option) =>
            answerWith({ type: "answer", givenAnswer: option, now: Date.now() })
          }
        />
      ) : (
        <TypedAnswer
          key={game.currentIndex}
          isLocked={isRevealed}
          onSubmit={(text) => answerWith({ type: "answer", givenAnswer: text, now: Date.now() })}
        />
      )}
      {isRevealed && lastAnswer && (
        <AnswerReveal
          question={shown.question}
          isCorrect={lastAnswer.isCorrect}
          isTimeUp={lastAnswer.givenAnswer === null}
          onNext={goToNext}
          onMarkRight={canMarkRight ? () => dispatch({ type: "markRight" }) : undefined}
          nextLabel={isLastQuestion ? "See results" : "Next"}
        />
      )}
      <ConfirmBox
        isOpen={isQuitOpen}
        title="Quit game?"
        message="This game's score will not be saved."
        confirmLabel="Quit"
        onConfirm={onQuit}
        onCancel={() => setIsQuitOpen(false)}
      />
    </main>
  );
}
