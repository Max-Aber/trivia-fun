// SoloSummary.tsx
// The end of an Individual game: score, time, best streak, personal best and missed questions.
// The personal best is decided and saved by SoloScreen; this screen only shows it.

import { Button } from "../components/Button.tsx";
import type { PersonalBest } from "../data/types.ts";
import type { SoloSummary as SoloSummaryNumbers } from "../game/soloGame.ts";
import { formatDuration } from "../game/stats.ts";

// The summary screen, with "Play again" (same settings) and "Change settings".
export function SoloSummary({
  summary,
  isNewBest,
  previousBest,
  onPlayAgain,
  onChangeSettings,
}: {
  summary: SoloSummaryNumbers;
  isNewBest: boolean;
  previousBest: PersonalBest | undefined;
  onPlayAgain: () => void;
  onChangeSettings: () => void;
}) {
  return (
    <main className="screen fade-in">
      <header className="screen-header">
        <h1 className="screen-title">Results</h1>
        <a className="link" href="#/">
          ← Home
        </a>
      </header>
      <p className="summary-score">
        {summary.score} / {summary.total}
      </p>
      {isNewBest && (
        <p className="result-correct" role="status">
          🏆 New personal best!
        </p>
      )}
      {!isNewBest && previousBest && (
        <p className="muted">
          Personal best: {previousBest.score} / {summary.total} in{" "}
          {formatDuration(previousBest.totalTimeMs)}
        </p>
      )}
      <dl className="summary-stats">
        <div>
          <dt>Total time</dt>
          <dd>{formatDuration(summary.totalTimeMs)}</dd>
        </div>
        <div>
          <dt>Best streak</dt>
          <dd>{summary.bestStreak}</dd>
        </div>
      </dl>
      {summary.missed.length > 0 && (
        <section className="stack" aria-labelledby="missed-heading">
          <h2 id="missed-heading" className="field-label">
            Missed questions
          </h2>
          <ul className="missed-list">
            {summary.missed.map((shown) => (
              <li key={shown.question.id}>
                {shown.question.question} <strong>{shown.question.answer}</strong>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="row">
        <Button variant="primary" onClick={onPlayAgain}>
          Play again
        </Button>
        <Button onClick={onChangeSettings}>Change settings</Button>
      </div>
    </main>
  );
}
