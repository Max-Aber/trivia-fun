// PrivacyScreen.tsx
// The privacy page: what the app stores about players, in plain English.
// Google's sign-in setup links to it, so keep it true when accounts change.

// The privacy page.
export function PrivacyScreen() {
  return (
    <main className="screen fade-in">
      <header className="screen-header">
        <h1 className="screen-title">Privacy</h1>
        <a className="link" href="#/">
          ← Home
        </a>
      </header>
      <h2 className="field-label">Without an account</h2>
      <p>
        Your settings, scores and seen questions stay in this browser. If you play the Daily
        Challenge, your answers and times are also saved on our database, under a random code that
        does not say who you are. They are deleted after you stop playing for 7 days.
      </p>
      <h2 className="field-label">With an account</h2>
      <p>
        When you sign in with Google, our database provider (Supabase) receives your email address
        and the basic profile Google shares, such as your name and picture. It keeps them privately
        for sign-in. The app never shows them to other players.
      </p>
      <p>
        We also store the nickname you choose, which questions you have seen and your Daily
        Challenge answers. The public leaderboard shows your nickname, score, time and streak.
      </p>
      <h2 className="field-label">Other services</h2>
      <p>
        Questions come from The Trivia API and the site is hosted by Cloudflare. Both see your IP
        address, as any website does. There are no ads or trackers, and nothing is sold.
      </p>
      <h2 className="field-label">Deleting your data</h2>
      <p>
        "Delete account" on the Account screen erases your account, nickname and history. "Reset my
        history" in Settings clears what is saved in this browser and your account's seen questions.
        For anything else, write to the support email shown on the Google sign-in screen.
      </p>
    </main>
  );
}
