// TimerBar.tsx
// A thin bar that shrinks as the question timer runs out.
// It turns the "wrong" colour in the last few seconds as a warning.

// From this many seconds left, the bar looks urgent.
const URGENT_SECONDS = 3;

// Shows the time left on a question as a shrinking bar.
export function TimerBar({
  totalSeconds,
  timeLeftMs,
}: {
  totalSeconds: number;
  timeLeftMs: number;
}) {
  const secondsLeft = Math.ceil(timeLeftMs / 1000);
  const totalMs = totalSeconds * 1000;
  const fractionLeft = totalMs > 0 ? Math.min(1, Math.max(0, timeLeftMs / totalMs)) : 0;
  const isUrgent = secondsLeft <= URGENT_SECONDS;

  return (
    <div
      className={isUrgent ? "timer-bar timer-bar-urgent" : "timer-bar"}
      role="progressbar"
      aria-label="Time left"
      aria-valuemin={0}
      aria-valuemax={totalSeconds}
      aria-valuenow={secondsLeft}
      aria-valuetext={`${secondsLeft} seconds left`}
    >
      <div className="timer-bar-fill" style={{ width: `${fractionLeft * 100}%` }} />
    </div>
  );
}
