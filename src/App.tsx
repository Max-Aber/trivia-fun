// App.tsx
// Chooses which screen to show from the address in the browser bar.
// Every screen lives in src/screens/; this file only picks one.

import { DailyScreen } from "./screens/DailyScreen.tsx";
import { HomeScreen } from "./screens/HomeScreen.tsx";
import { HostScreen } from "./screens/HostScreen.tsx";
import { SettingsScreen } from "./screens/SettingsScreen.tsx";
import { SoloScreen } from "./screens/SoloScreen.tsx";
import { TvScreen } from "./screens/TvScreen.tsx";
import { useHashRoute } from "./hooks/useHashRoute.ts";

// The whole app: one screen at a time, picked from the route.
export function App() {
  const route = useHashRoute();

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
      return <HomeScreen />;
  }
}
