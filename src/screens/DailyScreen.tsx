// DailyScreen.tsx
// The Daily Challenge at #/daily: start → play → result, once per day. A new day begins at
// midnight on the player's own clock. The server decides what has already been played.

import { useCallback, useState } from "react";
import { loadDailyStatus } from "../accounts/dailyApi.ts";
import type { Account } from "../accounts/useAccount.ts";
import { Button } from "../components/Button.tsx";
import { toDateKey } from "../game/daily.ts";
import { useLoaded } from "../hooks/useLoaded.ts";
import { DailyPlay } from "./DailyPlay.tsx";
import { DailyResult } from "./DailyResult.tsx";
import { DailyStart } from "./DailyStart.tsx";

// Waits until we know who is playing, so a signed-in player is never treated as a guest.
export function DailyScreen({ account }: { account: Account }) {
  // Fixed when the screen opens, so a game across midnight stays on the day it started.
  const [dateKey, setDateKey] = useState(() => toDateKey(new Date()));
  const startNewDay = useCallback(() => setDateKey(toDateKey(new Date())), []);

  if (account.status === "loading") {
    return <Loading />;
  }
  const isGuest = account.status === "signedOut";
  // The key starts the day afresh after midnight or after signing in or out.
  return (
    <DailyDay
      key={`${dateKey}-${isGuest}`}
      dateKey={dateKey}
      isGuest={isGuest}
      onNewDay={startNewDay}
    />
  );
}

function Loading() {
  return (
    <main className="screen">
      <p className="muted" role="status">
        Loading today&apos;s challenge…
      </p>
    </main>
  );
}

// One date's challenge.
function DailyDay(props: { dateKey: string; isGuest: boolean; onNewDay: () => void }) {
  const { dateKey, isGuest } = props;
  const load = useCallback(() => loadDailyStatus(dateKey), [dateKey]);
  const { state, retry } = useLoaded(load);
  const [isPlaying, setIsPlaying] = useState(false);
  const finish = useCallback(() => {
    setIsPlaying(false);
    retry();
  }, [retry]);

  if (isPlaying) {
    return <DailyPlay dateKey={dateKey} onFinish={finish} />;
  }
  if (state.name === "loading") {
    return <Loading />;
  }
  if (state.name === "failed") {
    return (
      <main className="screen">
        <p className="error-message" role="alert">
          Could not reach the Daily Challenge. Check your connection.
        </p>
        <div className="row">
          <Button variant="primary" onClick={retry}>
            Try again
          </Button>
          <a className="link" href="#/">
            ← Home
          </a>
        </div>
      </main>
    );
  }
  if (state.value === "finished") {
    return <DailyResult dateKey={dateKey} isGuest={isGuest} onNewDay={props.onNewDay} />;
  }
  return (
    <DailyStart
      dateKey={dateKey}
      isGuest={isGuest}
      isResuming={state.value === "playing"}
      onStarted={() => setIsPlaying(true)}
    />
  );
}
