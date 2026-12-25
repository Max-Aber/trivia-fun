// HomeScreen.tsx
// The first screen: the Trivialicious wordmark and the three ways to play.
// Each mode is a big link to its own screen address.

import type { Account } from "../accounts/useAccount.ts";
import { isStorageAvailable } from "../storage/storage.ts";

// The three modes shown as big buttons, in display order.
const MODES = [
  { href: "#/solo", title: "Individual", description: "Play alone at your own pace." },
  {
    href: "#/daily",
    title: "Daily Challenge",
    description: "Same 10 questions for everyone today.",
  },
  { href: "#/host", title: "Game Master", description: "Run a room game with a TV screen." },
] as const;

// The home screen: the three game modes plus links to Settings and the shortcut help.
export function HomeScreen(props: { account: Account; onShowShortcuts: () => void }) {
  const { account, onShowShortcuts } = props;
  return (
    <main className="screen fade-in">
      <div className="home-account">
        <a className="button button-secondary" href="#/account">
          {account.status === "signedIn" ? account.nickname : "Sign in"}
        </a>
      </div>
      <h1 className="wordmark">
        Trivia<span className="wordmark-accent">licious</span>
      </h1>
      <nav className="stack" aria-label="Game modes">
        {MODES.map((mode) => (
          <a key={mode.href} className="button button-big" href={mode.href}>
            <span className="button-big-title">{mode.title}</span>
            <span className="button-big-description">{mode.description}</span>
          </a>
        ))}
      </nav>
      {!isStorageAvailable() && (
        <p className="note" role="status">
          This browser is not letting Trivia-licious save anything (maybe a private window). You can
          still play, but scores and settings won't be remembered.
        </p>
      )}
      <div className="row home-links">
        <a className="link" href="#/stats">
          Stats
        </a>
        <a className="link" href="#/settings">
          Settings
        </a>
        <button type="button" className="link" onClick={onShowShortcuts}>
          Shortcuts (?)
        </button>
      </div>
      <p className="muted">
        Questions from{" "}
        <a href="https://the-trivia-api.com" target="_blank" rel="noopener noreferrer">
          The Trivia API
        </a>{" "}
        (
        <a
          href="https://creativecommons.org/licenses/by-nc/4.0/"
          target="_blank"
          rel="noopener noreferrer"
        >
          CC BY-NC 4.0
        </a>
        ) · <a href="#/privacy">Privacy</a>
      </p>
    </main>
  );
}
