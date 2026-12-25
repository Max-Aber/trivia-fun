// SettingsScreen.tsx
// Lets the player pick a colour theme, turn sounds on or off, and erase everything saved.
// Changes apply instantly and are remembered on this device.

import { useState } from "react";
import { forgetSeenIds } from "../accounts/accountApi.ts";
import type { Account } from "../accounts/useAccount.ts";
import { Button } from "../components/Button.tsx";
import { ConfirmBox } from "../components/ConfirmBox.tsx";
import type { Settings, ThemeName } from "../data/types.ts";
import { DEFAULT_SETTINGS, THEME_NAMES } from "../data/validateSaved.ts";
import { playSound } from "../sound/sounds.ts";
import { loadSettings, resetEverything, saveSettings } from "../storage/storage.ts";

// The name shown to the player for each theme.
const THEME_LABELS: Record<ThemeName, string> = {
  "charcoal-gold": "Charcoal & gold",
  "paper-light": "Paper light",
  "ember-warm": "Ember warm",
  "neon-night": "Neon night",
  "pastel-dream": "Pastel dream",
  "high-contrast": "High contrast",
};

// Switches the whole page to a theme straight away (themes.css reads data-theme on <html>).
function showTheme(theme: ThemeName): void {
  document.documentElement.dataset.theme = theme;
}

// The settings screen.
export function SettingsScreen({ account }: { account: Account }) {
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [resetMessage, setResetMessage] = useState("");

  // Applies and remembers new settings.
  function applySettings(newSettings: Settings) {
    showTheme(newSettings.theme);
    saveSettings(newSettings);
    setSettings(newSettings);
  }

  function toggleSound() {
    const isSoundOn = !settings.isSoundOn;
    applySettings({ ...settings, isSoundOn });
    if (isSoundOn) {
      playSound("correct");
    }
  }

  function confirmReset() {
    resetEverything();
    showTheme(DEFAULT_SETTINGS.theme);
    setSettings(DEFAULT_SETTINGS);
    setIsConfirmOpen(false);
    setResetMessage("Your history was reset.");
    if (account.status === "signedIn") {
      forgetSeenIds(account.userId).catch(() =>
        setResetMessage("This device was reset, but your account's history could not be cleared."),
      );
    }
  }

  return (
    <main className="screen fade-in">
      <header className="screen-header">
        <h1 className="screen-title">Settings</h1>
        <a className="link" href="#/">
          ← Home
        </a>
      </header>

      <section className="stack" aria-labelledby="theme-heading">
        <h2 id="theme-heading" className="field-label">
          Theme
        </h2>
        <div className="row">
          {THEME_NAMES.map((themeName) => (
            <button
              key={themeName}
              type="button"
              className="chip"
              aria-pressed={settings.theme === themeName}
              onClick={() => applySettings({ ...settings, theme: themeName })}
            >
              <span className="theme-swatch" data-theme={themeName} aria-hidden="true">
                <span className="theme-swatch-accent" />
              </span>
              {THEME_LABELS[themeName]}
            </button>
          ))}
        </div>
      </section>

      <section className="stack" aria-labelledby="sound-heading">
        <h2 id="sound-heading" className="field-label">
          Sound
        </h2>
        <div className="row">
          <button
            type="button"
            className="chip"
            aria-pressed={settings.isSoundOn}
            onClick={toggleSound}
          >
            {settings.isSoundOn ? "Sound on" : "Sound off"}
          </button>
        </div>
      </section>

      <section className="stack" aria-labelledby="history-heading">
        <h2 id="history-heading" className="field-label">
          History
        </h2>
        <p className="muted">
          Forget played questions, personal bests, daily results and settings.
        </p>
        <div className="row">
          <Button onClick={() => setIsConfirmOpen(true)}>Reset my history</Button>
        </div>
        {resetMessage && (
          <p className="note" role="status">
            {resetMessage}
          </p>
        )}
      </section>

      <ConfirmBox
        isOpen={isConfirmOpen}
        title="Reset everything?"
        message="This erases your saved history and settings on this device, and your account's seen questions if you are signed in. It cannot be undone."
        confirmLabel="Reset"
        onConfirm={confirmReset}
        onCancel={() => setIsConfirmOpen(false)}
      />
    </main>
  );
}
