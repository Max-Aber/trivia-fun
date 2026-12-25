// App.tsx
// Chooses which screen to show from the address in the browser bar, and owns the
// "Shortcuts" help panel, which the ? key opens on every screen except the TV.

import { useEffect, useRef, useState } from "react";
import { useAccount, type Account } from "./accounts/useAccount.ts";
import { ShortcutHelp } from "./components/ShortcutHelp.tsx";
import { useHashRoute, type Route } from "./hooks/useHashRoute.ts";
import { useKeyboard } from "./hooks/useKeyboard.ts";
import { AccountScreen } from "./screens/AccountScreen.tsx";
import { DailyScreen } from "./screens/DailyScreen.tsx";
import { HomeScreen } from "./screens/HomeScreen.tsx";
import { HostScreen } from "./screens/HostScreen.tsx";
import { PrivacyScreen } from "./screens/PrivacyScreen.tsx";
import { SettingsScreen } from "./screens/SettingsScreen.tsx";
import { SoloScreen } from "./screens/SoloScreen.tsx";
import { StatsScreen } from "./screens/StatsScreen.tsx";
import { TvScreen } from "./screens/TvScreen.tsx";

// The whole app: one screen at a time, picked from the route, plus the help panel.
export function App() {
  const route = useHashRoute();
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  // The TV window has no controls, so it gets no help panel either.
  const isTv = route === "/tv";

  const { account, refresh } = useAccount(!isTv);
  useNicknamePrompt(route, account);

  useKeyboard({ "?": () => setIsHelpOpen((isOpen) => !isOpen) }, !isTv);

  return (
    <div className="app">
      <CurrentScreen
        route={route}
        account={account}
        refresh={refresh}
        onShowShortcuts={() => setIsHelpOpen(true)}
      />
      {!isTv && <ShortcutHelp isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} />}
    </div>
  );
}

// After a first sign-in (which lands on Home), opens the nickname screen once.
function useNicknamePrompt(route: Route, account: Account): void {
  const hasPrompted = useRef(false);
  useEffect(() => {
    if (!hasPrompted.current && route === "/" && account.status === "needsNickname") {
      hasPrompted.current = true;
      window.location.hash = "#/account";
    }
  }, [route, account.status]);
}

// Picks the screen component for a route.
function CurrentScreen(props: {
  route: Route;
  account: Account;
  refresh: () => void;
  onShowShortcuts: () => void;
}) {
  const { route, account, refresh, onShowShortcuts } = props;
  switch (route) {
    case "/solo":
      return <SoloScreen />;
    case "/daily":
      return <DailyScreen account={account} />;
    case "/stats":
      return <StatsScreen account={account} />;
    case "/host":
      return <HostScreen />;
    case "/tv":
      return <TvScreen />;
    case "/settings":
      return <SettingsScreen account={account} />;
    case "/account":
      return <AccountScreen account={account} refresh={refresh} />;
    case "/privacy":
      return <PrivacyScreen />;
    case "/":
      return <HomeScreen account={account} onShowShortcuts={onShowShortcuts} />;
  }
}
