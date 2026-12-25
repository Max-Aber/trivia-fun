// AccountScreen.tsx
// Sign in with Google, pick a nickname, and manage the account: rename, sign out or delete.
// Playing never requires an account.

import { useState } from "react";
import {
  createProfile,
  deleteAccount,
  renameProfile,
  saveSeenIds,
  signInWithGoogle,
  signOut,
} from "../accounts/accountApi.ts";
import type { Account } from "../accounts/useAccount.ts";
import { Button } from "../components/Button.tsx";
import { ConfirmBox } from "../components/ConfirmBox.tsx";
import { loadPlayedIds } from "../storage/storage.ts";
import { NicknameForm } from "./NicknameForm.tsx";

// The account screen.
export function AccountScreen({ account, refresh }: { account: Account; refresh: () => void }) {
  return (
    <main className="screen fade-in">
      <header className="screen-header">
        <h1 className="screen-title">Account</h1>
        <a className="link" href="#/">
          ← Home
        </a>
      </header>
      <AccountBody account={account} refresh={refresh} />
      <p className="note">
        <a href="#/privacy">What we store about you</a>
      </p>
    </main>
  );
}

// The part that depends on whether someone is signed in.
function AccountBody({ account, refresh }: { account: Account; refresh: () => void }) {
  switch (account.status) {
    case "loading":
      return <p className="muted">Loading…</p>;
    case "failed":
      return (
        <div className="stack">
          <p className="error-message">Could not reach your account. Try again soon.</p>
          <div className="row">
            <Button onClick={refresh}>Try again</Button>
            <Button variant="danger" onClick={() => void signOut()}>
              Sign out
            </Button>
          </div>
        </div>
      );
    case "signedOut":
      return <SignInPanel />;
    case "needsNickname":
      return <FirstNickname userId={account.userId} refresh={refresh} />;
    case "signedIn":
      return <Profile userId={account.userId} nickname={account.nickname} refresh={refresh} />;
  }
}

// The Google button for people who are not signed in.
function SignInPanel() {
  const [hasFailed, setHasFailed] = useState(false);
  return (
    <div className="stack">
      <p>Sign in so questions you have seen don't repeat on your other devices.</p>
      <div className="row">
        <Button
          variant="primary"
          onClick={() => signInWithGoogle().catch(() => setHasFailed(true))}
        >
          Sign in with Google
        </Button>
      </div>
      {hasFailed && <p className="field-error">Could not start sign-in. Try again soon.</p>}
    </div>
  );
}

// Shown once, right after the first sign-in.
function FirstNickname({ userId, refresh }: { userId: string; refresh: () => void }) {
  // Creates the profile and gives the new account this browser's history.
  async function save(nickname: string) {
    await createProfile(userId, nickname);
    // Losing the old history is not worth blocking sign-up over.
    await saveSeenIds(loadPlayedIds()).catch(() => {});
    refresh();
  }
  return (
    <div className="stack">
      <p>Pick a nickname to finish setting up your account.</p>
      <NicknameForm initialName="" saveLabel="Save" onSave={save} />
      <div className="row">
        <Button variant="danger" onClick={() => void signOut()}>
          Sign out
        </Button>
      </div>
    </div>
  );
}

// The signed-in player's nickname and account buttons.
function Profile(props: { userId: string; nickname: string; refresh: () => void }) {
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [error, setError] = useState("");

  async function rename(nickname: string) {
    await renameProfile(props.userId, nickname);
    props.refresh();
  }

  function confirmDelete() {
    setIsConfirmOpen(false);
    deleteAccount().catch(() => setError("Could not delete the account. Try again soon."));
  }

  return (
    <div className="stack">
      <p>
        Signed in as <strong>{props.nickname}</strong>
      </p>
      <NicknameForm initialName={props.nickname} saveLabel="Rename" onSave={rename} />
      <div className="row">
        <Button variant="danger" onClick={() => void signOut()}>
          Sign out
        </Button>
        <Button variant="danger-outline" onClick={() => setIsConfirmOpen(true)}>
          Delete account
        </Button>
      </div>
      {error && <p className="field-error">{error}</p>}
      <ConfirmBox
        isOpen={isConfirmOpen}
        title="Delete your account?"
        message="This erases your nickname and account history for good. It cannot be undone."
        confirmLabel="Delete"
        isDangerous
        onConfirm={confirmDelete}
        onCancel={() => setIsConfirmOpen(false)}
      />
    </div>
  );
}
