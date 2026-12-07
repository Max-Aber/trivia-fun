// HomeScreen.tsx
// The first screen: the Trivia Fun wordmark and the three ways to play.
// Each mode is a big link to its own screen address.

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

// The home screen. The shortcuts button only shows when onShowShortcuts is given.
export function HomeScreen({ onShowShortcuts }: { onShowShortcuts?: () => void }) {
  return (
    <main className="screen fade-in">
      <h1 className="wordmark">
        trivia<span className="wordmark-accent">fun</span>
      </h1>
      <nav className="stack" aria-label="Game modes">
        {MODES.map((mode) => (
          <a key={mode.href} className="button button-big" href={mode.href}>
            <span className="button-big-title">{mode.title}</span>
            <span className="button-big-description">{mode.description}</span>
          </a>
        ))}
      </nav>
      <div className="row home-links">
        <a className="link" href="#/settings">
          Settings
        </a>
        {onShowShortcuts && (
          <button type="button" className="link" onClick={onShowShortcuts}>
            Shortcuts (?)
          </button>
        )}
      </div>
    </main>
  );
}
