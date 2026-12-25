// useLoaded.ts
// Runs a loading function when a screen appears and says whether it is loading, failed or ready.
// retry() loads again. Used by the leaderboard and stats.

import { useCallback, useEffect, useState } from "react";

// The three things a screen can show while fetching something.
export type Loaded<T> = { name: "loading" } | { name: "failed" } | { name: "ready"; value: T };

// load must stay the same between renders (wrap it in useCallback) or it would reload forever.
export function useLoaded<T>(load: () => Promise<T>): { state: Loaded<T>; retry: () => void } {
  const [state, setState] = useState<Loaded<T>>({ name: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let isCurrent = true;
    load()
      .then((value) => {
        if (isCurrent) setState({ name: "ready", value });
      })
      .catch(() => {
        if (isCurrent) setState({ name: "failed" });
      });
    return () => {
      isCurrent = false;
    };
  }, [load, attempt]);

  const retry = useCallback(() => {
    setState({ name: "loading" });
    setAttempt((current) => current + 1);
  }, []);
  return { state, retry };
}
