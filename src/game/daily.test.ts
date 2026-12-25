// daily.test.ts
// Tests for the date helper, the midnight countdown and the share text.

import { describe, expect, it } from "vitest";
import { formatDailyShareText, millisecondsUntilNextDay, toDateKey } from "./daily.ts";

describe("toDateKey", () => {
  it("formats the local date with zero padding", () => {
    expect(toDateKey(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });
});

describe("millisecondsUntilNextDay", () => {
  it("counts down to local midnight", () => {
    expect(millisecondsUntilNextDay(new Date(2026, 11, 7, 23, 59, 0))).toBe(60_000);
  });
});

describe("formatDailyShareText", () => {
  it("matches the exact share format", () => {
    const answers = [true, true, false, true, true, true, false, true, true, true];
    expect(formatDailyShareText("2026-12-07", answers, 102_000)).toBe(
      "Trivia-licious daily 2026-12-07: 8/10 in 1:42\n🟩🟩🟥🟩🟩🟩🟥🟩🟩🟩",
    );
  });
});
