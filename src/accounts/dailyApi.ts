// dailyApi.ts
// Everything the Daily Challenge asks Supabase: start, next question, answer, result,
// leaderboard and stats. Works signed out too, using this browser's random guest code.
// The server does all the timing and scoring. Every reply is checked before use.

import {
  parseDailyOutcome,
  parseDailyQuestion,
  parseDailyStats,
  parseDailyVerdict,
  parseLeaderboard,
  type DailyOutcome,
  type DailyQuestion,
  type DailyStats,
  type DailyVerdict,
  type LeaderboardRow,
} from "../data/validateDaily.ts";
import { loadGuestCode } from "../storage/storage.ts";
import { AccountError } from "./accountApi.ts";
import { supabase } from "./supabaseClient.ts";

const FAILED_MESSAGE = "Could not reach the Daily Challenge. Try again soon.";

// Where today's attempt stands.
export type DailyStatus = "none" | "playing" | "finished";

// Calls one database function and returns its raw reply.
async function call(name: string, args: Record<string, unknown>): Promise<unknown> {
  const { data, error } = await supabase.rpc(name, args);
  if (error) {
    throw new AccountError(error.message.includes("NO_SET") ? "NO_SET" : FAILED_MESSAGE);
  }
  return data;
}

// The arguments most functions take.
function forDate(dateKey: string) {
  return { d: dateKey, guest_code: loadGuestCode() };
}

function checked<T>(value: T | null): T {
  if (value === null) {
    throw new AccountError(FAILED_MESSAGE);
  }
  return value;
}

// Whether this player has started or finished the date's quiz.
export async function loadDailyStatus(dateKey: string): Promise<DailyStatus> {
  const status = await call("daily_status", forDate(dateKey));
  return status === "playing" || status === "finished" ? status : "none";
}

// Starts the attempt. The first player of the day also has the quiz created.
export async function startDaily(dateKey: string): Promise<void> {
  try {
    await call("daily_start", forDate(dateKey));
  } catch (error) {
    if (!(error instanceof AccountError) || error.message !== "NO_SET") {
      throw error;
    }
    const reply = await supabase.functions.invoke("create-daily", { body: { date: dateKey } });
    if (reply.error) {
      throw new AccountError(FAILED_MESSAGE);
    }
    await call("daily_start", forDate(dateKey));
  }
}

// The next unanswered question, or null when all are answered.
export async function loadDailyQuestion(dateKey: string): Promise<DailyQuestion | null> {
  const reply = await call("daily_question", forDate(dateKey));
  return reply === null ? null : checked(parseDailyQuestion(reply));
}

// Sends the chosen option (1 to 4), or null when time ran out.
export async function sendDailyAnswer(
  dateKey: string,
  choice: number | null,
): Promise<DailyVerdict> {
  const reply = await call("daily_answer", { ...forDate(dateKey), choice });
  return checked(parseDailyVerdict(reply));
}

// The finished quiz's score and review.
export async function loadDailyOutcome(dateKey: string): Promise<DailyOutcome> {
  return checked(parseDailyOutcome(await call("daily_result", forDate(dateKey))));
}

// The date's public leaderboard.
export async function loadLeaderboard(dateKey: string): Promise<LeaderboardRow[]> {
  return checked(parseLeaderboard(await call("daily_leaderboard", { d: dateKey })));
}

// The signed-in player's numbers.
export async function loadDailyStats(todayKey: string): Promise<DailyStats> {
  return checked(parseDailyStats(await call("my_daily_stats", { today: todayKey })));
}

// Moves results played as a guest in this browser to the signed-in account.
export async function claimGuestResults(): Promise<void> {
  await call("daily_claim", { guest_code: loadGuestCode() });
}
