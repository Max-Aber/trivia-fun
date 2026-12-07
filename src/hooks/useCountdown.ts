// useCountdown.ts
// The question timer: counts down smoothly, pauses, restarts on a new question,
// and tells the screen when time is up and when each of the last 3 seconds starts.

import { useEffect, useRef, useState } from "react";

// How often the time left is updated, in milliseconds (smooth enough for the bar).
const UPDATE_EVERY_MS = 100;
// onTick is called for each of this many final seconds (for the tick sound).
const TICK_SECONDS = 3;

// Counts down from totalSeconds and returns the time left in ms (null when there is no timer).
export function useCountdown(options: {
  totalSeconds: number | null;
  isRunning: boolean;
  resetKey: string | number;
  onTimeUp: () => void;
  onTick?: (secondsLeft: number) => void;
}): number | null {
  const { totalSeconds, isRunning, resetKey } = options;
  const fullTimeMs = totalSeconds === null ? 0 : totalSeconds * 1000;
  const [timeLeftMs, setTimeLeftMs] = useState(fullTimeMs);

  // Restart (during render, as React recommends) when the question or timer length changes.
  const resetMarker = `${resetKey}|${totalSeconds}`;
  const [lastResetMarker, setLastResetMarker] = useState(resetMarker);
  if (lastResetMarker !== resetMarker) {
    setLastResetMarker(resetMarker);
    setTimeLeftMs(fullTimeMs);
  }

  // Refs let the running timer use the newest callbacks and value without restarting.
  const optionsRef = useRef(options);
  const timeLeftRef = useRef(timeLeftMs);
  useEffect(() => {
    optionsRef.current = options;
    timeLeftRef.current = timeLeftMs;
  });

  useEffect(() => {
    const startTimeLeftMs = timeLeftRef.current;
    // Never starting from 0 is what makes onTimeUp fire only once.
    if (!isRunning || totalSeconds === null || startTimeLeftMs <= 0) {
      return;
    }
    const startedAt = performance.now();
    let lastSecondSeen = Math.ceil(startTimeLeftMs / 1000);

    const intervalId = setInterval(() => {
      const remainingMs = Math.max(0, startTimeLeftMs - (performance.now() - startedAt));
      setTimeLeftMs(remainingMs);
      const secondsLeft = Math.ceil(remainingMs / 1000);
      if (secondsLeft < lastSecondSeen && secondsLeft > 0 && secondsLeft <= TICK_SECONDS) {
        optionsRef.current.onTick?.(secondsLeft);
      }
      lastSecondSeen = secondsLeft;
      if (remainingMs <= 0) {
        clearInterval(intervalId);
        optionsRef.current.onTimeUp();
      }
    }, UPDATE_EVERY_MS);
    return () => clearInterval(intervalId);
  }, [isRunning, totalSeconds, resetKey]);

  return totalSeconds === null ? null : timeLeftMs;
}
