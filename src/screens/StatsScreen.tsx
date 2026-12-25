// StatsScreen.tsx
// The signed-in player's Daily Challenge numbers: streak, best result, how often they are right
// in each category and difficulty, and recent days.

import { useCallback } from "react";
import { loadDailyStats } from "../accounts/dailyApi.ts";
import type { Account } from "../accounts/useAccount.ts";
import { Button } from "../components/Button.tsx";
import { findCategory } from "../data/categories.ts";
import type { DailyStats, Tally } from "../data/validateDaily.ts";
import { toDateKey } from "../game/daily.ts";
import { formatDuration } from "../game/stats.ts";
import { useLoaded } from "../hooks/useLoaded.ts";

// The stats screen; signed-out visitors are pointed to sign-in.
export function StatsScreen({ account }: { account: Account }) {
  const isSignedIn = account.status === "signedIn" || account.status === "needsNickname";
  return (
    <main className="screen fade-in">
      <header className="screen-header">
        <h1 className="screen-title">Your stats</h1>
        <a className="link" href="#/">
          ← Home
        </a>
      </header>
      {isSignedIn ? (
        <Stats />
      ) : (
        <p>
          <a href="#/account">Sign in</a> to track your stats and streaks.
        </p>
      )}
    </main>
  );
}

function Stats() {
  const load = useCallback(() => loadDailyStats(toDateKey(new Date())), []);
  const { state, retry } = useLoaded(load);
  if (state.name === "loading") {
    return <p className="muted">Loading…</p>;
  }
  if (state.name === "failed") {
    return (
      <div className="row">
        <span className="field-error">Could not load your stats.</span>
        <Button onClick={retry}>Try again</Button>
      </div>
    );
  }
  return state.value.played === 0 ? (
    <p>
      Finish a <a href="#/daily">Daily Challenge</a> to see your stats.
    </p>
  ) : (
    <StatsBody stats={state.value} />
  );
}

function StatsBody({ stats }: { stats: DailyStats }) {
  return (
    <>
      <dl className="summary-stats">
        <div>
          <dt>Days played</dt>
          <dd>{stats.played}</dd>
        </div>
        <div>
          <dt>Daily streak</dt>
          <dd>{stats.streak}</dd>
        </div>
        <div>
          <dt>Best score</dt>
          <dd>
            {stats.bestScore}/10
            {stats.bestTimeMs !== null && ` in ${formatDuration(stats.bestTimeMs)}`}
          </dd>
        </div>
      </dl>
      <TallyList title="By category" tallies={stats.byCategory} />
      <TallyList title="By difficulty" tallies={stats.byDifficulty} />
      <section className="stack">
        <h2 className="field-label">Recent days</h2>
        <ul className="scoreboard">
          {stats.history.map((day) => (
            <li key={day.date} className="scoreboard-row">
              <span>{day.date}</span>
              <span>
                {day.score}/10 · {formatDuration(day.totalTimeMs)}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

// "Science 7 of 9 (78%)" rows.
function TallyList({ title, tallies }: { title: string; tallies: Tally[] }) {
  return (
    <section className="stack">
      <h2 className="field-label">{title}</h2>
      <ul className="scoreboard">
        {tallies.map((tally) => (
          <li key={tally.name} className="scoreboard-row">
            <span>{findCategory(tally.name)?.name ?? tally.name}</span>
            <span>
              {tally.correct} of {tally.total} ({Math.round((100 * tally.correct) / tally.total)}%)
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
