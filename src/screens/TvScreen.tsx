// TvScreen.tsx
// The TV window (#/tv): shows the host's question, options, scores and, after Reveal, the answer.
// It only listens: it says hello once so the host sends the current view, and never changes scores.
// A view of null means no host is running a game, so it shows "Waiting for the host…".

import { useEffect, useState } from "react";
import { Scoreboard } from "../components/Scoreboard.tsx";
import { openTvChannel } from "../sync/tvChannel.ts";
import type { TvView } from "../sync/tvMessages.ts";

// True when this browser lets a page go full screen.
function canGoFullScreen(): boolean {
  return (
    typeof document.documentElement.requestFullscreen === "function" && document.fullscreenEnabled
  );
}

// Asks for full screen; some browsers refuse, which is fine.
async function goFullScreen() {
  try {
    await document.documentElement.requestFullscreen();
  } catch {
    // Refused (for example inside a frame): the TV still works in a normal window.
  }
}

// The whole TV window.
export function TvScreen() {
  const [view, setView] = useState<TvView | null>(null);

  // One channel per mount; the hello makes an already-running host send its view straight away.
  useEffect(() => {
    const channel = openTvChannel((message) => {
      if (message.type === "tvState") {
        setView(message.view);
      }
    });
    channel.send({ type: "tvHello" });
    return () => channel.close();
  }, []);

  return (
    <main className="tv-screen fade-in">
      {canGoFullScreen() && (
        <button type="button" className="tv-fullscreen-button" onClick={goFullScreen}>
          Full screen
        </button>
      )}
      <TvContent view={view} />
    </main>
  );
}

// What fills the TV: waiting text, the final standings, or the current question.
function TvContent({ view }: { view: TvView | null }) {
  if (view === null) {
    return <p className="tv-waiting">Waiting for the host…</p>;
  }
  if (view.phase === "finished") {
    return (
      <>
        <h1 className="tv-winner">
          {view.winnerName === null ? "Game over" : `${view.winnerName} wins!`}
        </h1>
        <Scoreboard scores={view.scores} variant="tv" />
      </>
    );
  }
  return (
    <>
      {view.question === null ? (
        <p className="tv-waiting">Get ready…</p>
      ) : (
        <section className="stack">
          <p className="tv-meta">
            Question {view.questionNumber} · {view.question.category} · {view.question.difficulty}
          </p>
          <h1 className="tv-question">{view.question.text}</h1>
          {view.options.length > 0 && (
            <ol className="tv-options">
              {view.options.map((option) => (
                <li key={option} className="tv-option">
                  {option}
                </li>
              ))}
            </ol>
          )}
          {view.reveal && (
            <>
              <p className="tv-answer">{view.reveal.answer}</p>
              {view.reveal.funFact && <p className="tv-fun-fact">{view.reveal.funFact}</p>}
            </>
          )}
        </section>
      )}
      <Scoreboard scores={view.scores} variant="tv" />
    </>
  );
}
