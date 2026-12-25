// accountApi.ts
// Everything the app can ask Supabase to do: sign in and out, the nickname, the history of seen
// questions, and deleting the account. Each function throws AccountError with a friendly message.

import { parsePlayedIds } from "../data/validateSaved.ts";
import { isRecord } from "../data/validate.ts";
import { supabase } from "./supabaseClient.ts";

// The database's code for "that value is already taken".
const DUPLICATE_CODE = "23505";

// A problem the player can be told about.
export class AccountError extends Error {}

// Throws the friendly message if a request failed.
function assertOk(error: { code?: string } | null): void {
  if (error?.code === DUPLICATE_CODE) {
    throw new AccountError("That nickname is taken. Try another.");
  }
  if (error) {
    throw new AccountError("Could not reach your account. Try again soon.");
  }
}

// Calls back with the player's ID (or null when signed out), now and on every change.
export function watchSignIn(onChange: (userId: string | null) => void): () => void {
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    onChange(session?.user.id ?? null);
  });
  return () => data.subscription.unsubscribe();
}

// Leaves the page for Google, which sends the player back to the home screen.
export async function signInWithGoogle(): Promise<void> {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${window.location.origin}/` },
  });
  assertOk(error);
}

// Signs out this browser only.
export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut({ scope: "local" });
  assertOk(error);
}

// The player's nickname, or null if they have not picked one yet.
export async function loadNickname(userId: string): Promise<string | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("nickname")
    .eq("id", userId)
    .maybeSingle();
  assertOk(error);
  return isRecord(data) && typeof data.nickname === "string" ? data.nickname : null;
}

// Saves the first nickname (which creates the profile).
export async function createProfile(userId: string, nickname: string): Promise<void> {
  const { error } = await supabase.from("profiles").insert({ id: userId, nickname });
  assertOk(error);
}

// Changes the nickname.
export async function renameProfile(userId: string, nickname: string): Promise<void> {
  const { error } = await supabase.from("profiles").update({ nickname }).eq("id", userId);
  assertOk(error);
}

// The IDs of the questions this account has seen.
export async function loadSeenIds(): Promise<string[]> {
  const { data, error } = await supabase.rpc("my_seen_questions");
  assertOk(error);
  return parsePlayedIds(data);
}

// Adds questions to this account's history.
export async function saveSeenIds(questionIds: string[]): Promise<void> {
  const { error } = await supabase.rpc("remember_questions", { question_ids: questionIds });
  assertOk(error);
}

// Empties this account's question history.
export async function forgetSeenIds(userId: string): Promise<void> {
  const { error } = await supabase.from("seen_questions").delete().eq("user_id", userId);
  assertOk(error);
}

// Erases the account and everything stored for it, then signs out.
export async function deleteAccount(): Promise<void> {
  const { error } = await supabase.rpc("delete_account");
  assertOk(error);
  await signOut();
}
