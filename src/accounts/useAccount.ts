// useAccount.ts
// Who is signed in, for the whole app. Also keeps the seen-question history in step between
// this browser and the account, so questions don't repeat on a player's other devices.

import { useCallback, useEffect, useState } from "react";
import { addPlayedIds, onPlayedIdsAdded } from "../storage/storage.ts";
import { claimGuestResults } from "./dailyApi.ts";
import { loadNickname, loadSeenIds, saveSeenIds, watchSignIn } from "./accountApi.ts";

// Where the player is in signing in.
export type Account =
  | { status: "loading" }
  | { status: "signedOut" }
  | { status: "failed" }
  | { status: "needsNickname"; userId: string }
  | { status: "signedIn"; userId: string; nickname: string };

// Copies the account's history here and sends it every newly seen question. Returns the "stop".
function syncSeenQuestions(): () => void {
  // History sync is a bonus: if it fails, the game carries on with this browser's own list.
  const ignore = () => {};
  loadSeenIds().then(addPlayedIds).catch(ignore);
  return onPlayedIdsAdded((ids) => void saveSeenIds(ids).catch(ignore));
}

// The current account, plus refresh() to read it again after the nickname changes.
export function useAccount(isEnabled: boolean): { account: Account; refresh: () => void } {
  // undefined until Supabase has told us whether anyone is signed in.
  const [userId, setUserId] = useState<string | null | undefined>(undefined);
  const [account, setAccount] = useState<Account>({ status: "loading" });
  const [version, setVersion] = useState(0);

  useEffect(() => (isEnabled ? watchSignIn(setUserId) : undefined), [isEnabled]);

  useEffect(() => {
    if (!userId) {
      return;
    }
    let isCurrent = true;
    // Guest results move to the account first, so the Daily screen sees them. Failing is not fatal.
    claimGuestResults()
      .catch(() => {})
      .then(() => loadNickname(userId))
      .then((nickname) => {
        if (!isCurrent) return;
        setAccount(
          nickname === null
            ? { status: "needsNickname", userId }
            : { status: "signedIn", userId, nickname },
        );
      })
      .catch(() => {
        if (isCurrent) setAccount({ status: "failed" });
      });
    return () => {
      isCurrent = false;
    };
  }, [userId, version]);

  // Only once the profile exists, so a brand-new account is set up first.
  const syncedUserId = account.status === "signedIn" ? userId : null;
  useEffect(() => (syncedUserId ? syncSeenQuestions() : undefined), [syncedUserId]);

  const refresh = useCallback(() => setVersion((current) => current + 1), []);
  if (userId === null) {
    return { account: { status: "signedOut" }, refresh };
  }
  return { account, refresh };
}
