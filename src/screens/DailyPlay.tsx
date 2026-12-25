// DailyPlay.tsx
// Plays the Daily Challenge: asks the server for one question at a time, sends the answer and
// shows the verdict. The server keeps the real clock, so leaving does not pause the timer.

import { useCallback, useEffect, useRef, useState } from "react";
import { loadDailyQuestion, sendDailyAnswer } from "../accounts/dailyApi.ts";
import { AnswerReveal } from "../components/AnswerReveal.tsx";
import { Button } from "../components/Button.tsx";
import { OptionButtons } from "../components/OptionButtons.tsx";
import { QuestionCard } from "../components/QuestionCard.tsx";
import { TimerBar } from "../components/TimerBar.tsx";
import type { DailyQuestion, DailyVerdict } from "../data/validateDaily.ts";
import { DAILY_SECONDS_PER_QUESTION } from "../game/daily.ts";
import { useCountdown } from "../hooks/useCountdown.ts";
import { playSound } from "../sound/sounds.ts";

const QUESTION_COUNT = 10;

// Loads each question, and sends each answer once.
function useDailyRound(dateKey: string, onFinish: () => void) {
  const [question, setQuestion] = useState<DailyQuestion | null>(null);
  const [verdict, setVerdict] = useState<DailyVerdict | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const isSending = useRef(false);

  const next = useCallback(() => {
    loadDailyQuestion(dateKey)
      .then((loaded) => {
        if (loaded === null) {
          onFinish();
          return;
        }
        setHasFailed(false);
        setVerdict(null);
        setChosen(null);
        setQuestion(loaded);
        isSending.current = false;
      })
      .catch(() => setHasFailed(true));
  }, [dateKey, onFinish]);

  useEffect(() => next(), [next]);

  function answer(option: string | null) {
    if (question === null || isSending.current) {
      return;
    }
    isSending.current = true;
    setChosen(option);
    const choice = option === null ? null : question.choices.indexOf(option) + 1;
    sendDailyAnswer(dateKey, choice)
      .then((reply) => {
        playSound(reply.isCorrect ? "correct" : "wrong");
        setVerdict(reply);
      })
      .catch(() => setHasFailed(true));
  }

  return { question, verdict, chosen, hasFailed, next, answer };
}

// One day's quiz from the next unanswered question to the last.
export function DailyPlay({ dateKey, onFinish }: { dateKey: string; onFinish: () => void }) {
  const { question, verdict, chosen, hasFailed, next, answer } = useDailyRound(dateKey, onFinish);
  const timeLeftMs = useCountdown({
    // A question reopened after its time ran out gets one second, so it still moves on.
    totalSeconds: question === null ? null : Math.max(1, question.secondsLeft),
    isRunning: chosen === null && verdict === null,
    resetKey: question?.position ?? 0,
    onTimeUp: () => answer(null),
    onTick: () => playSound("tick"),
  });

  if (hasFailed) {
    return (
      <main className="screen">
        <p className="error-message" role="alert">
          Lost the connection. The clock on this question keeps running.
        </p>
        <div className="row">
          <Button variant="primary" onClick={next}>
            Carry on
          </Button>
        </div>
      </main>
    );
  }
  if (question === null) {
    return (
      <main className="screen">
        <p className="muted" role="status">
          Loading…
        </p>
      </main>
    );
  }
  return (
    <main className="screen fade-in">
      <QuestionCard
        question={question}
        questionNumber={question.position}
        totalQuestions={QUESTION_COUNT}
      />
      {timeLeftMs !== null && (
        <TimerBar totalSeconds={DAILY_SECONDS_PER_QUESTION} timeLeftMs={timeLeftMs} />
      )}
      <OptionButtons
        options={question.choices}
        correctAnswer={verdict?.correctChoice ?? null}
        chosenOption={chosen}
        isLocked={chosen !== null || verdict !== null}
        onChoose={answer}
      />
      {verdict && (
        <AnswerReveal
          question={{ answer: verdict.correctChoice, funFact: verdict.explanation }}
          isCorrect={verdict.isCorrect}
          isTimeUp={verdict.isTimeUp}
          onNext={next}
          nextLabel={question.position === QUESTION_COUNT ? "See results" : "Next"}
        />
      )}
    </main>
  );
}
