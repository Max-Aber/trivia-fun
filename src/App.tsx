// App.tsx
// Chooses which screen to show from the address in the browser bar, and owns the
// "Shortcuts" help panel, which the ? key opens on every screen except the TV.

import { useState } from "react";
import { ShortcutHelp } from "./components/ShortcutHelp.tsx";
import { useHashRoute, type Route } from "./hooks/useHashRoute.ts";
import { useKeyboard } from "./hooks/useKeyboard.ts";
import { DailyScreen } from "./screens/DailyScreen.tsx";
import { HomeScreen } from "./screens/HomeScreen.tsx";
import { HostScreen } from "./screens/HostScreen.tsx";
import { SettingsScreen } from "./screens/SettingsScreen.tsx";
import { SoloScreen } from "./screens/SoloScreen.tsx";
import { TvScreen } from "./screens/TvScreen.tsx";

// The whole app: one screen at a time, picked from the route, plus the help panel.
export function App() {
  const route = useHashRoute();
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  // The TV window has no controls, so it gets no help panel either.
  const isTv = route === "/tv";

  useKeyboard({ "?": () => setIsHelpOpen((isOpen) => !isOpen) }, !isTv);

  return (
    <div className="app">
      <CurrentScreen route={route} onShowShortcuts={() => setIsHelpOpen(true)} />
      {!isTv && <ShortcutHelp isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} />}
    </div>
  );
}

// Picks the screen component for a route.
function CurrentScreen({ route, onShowShortcuts }: { route: Route; onShowShortcuts: () => void }) {
  switch (route) {
    case "/solo":
      return <SoloScreen />;
    case "/daily":
      return <DailyScreen />;
    case "/host":
      return <HostScreen />;
    case "/tv":
      return <TvScreen />;
    case "/settings":
      return <SettingsScreen />;
    case "/":
      return <HomeScreen onShowShortcuts={onShowShortcuts} />;
  }
}
